import {
  activateToFRangesWhenDetected,
  createToFCalibration,
  isToFCalibrationDirty,
  isToFDistanceDetected,
  readToFReadings,
  readToFRanges,
  saveToFRange,
} from "../../../../../shared/src/tof-ranges";
import { describe, expect, it, vi } from "vitest";

const range = [true, 5, 8];
const reply = (value: object) => ({ sent: true, line: JSON.stringify(value) });

describe("ToF ranges", () => {
  it("enables ranges only once when a ToF sensor is detected", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(reply({ status: "ok", enabled: false, modules: [range], hopper: [false, 5, 8] }))
      .mockResolvedValueOnce(reply({ status: "ok" }));
    expect(await activateToFRangesWhenDetected(request)).toMatchObject({ enabled: true });
    expect(request.mock.calls.map(([command]) => command)).toEqual([
      { getToFRanges: true },
      { enableToFRanges: true },
    ]);
  });

  it("leaves IR-only and unsupported sorters unchanged", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(reply({ status: "ok", enabled: false, modules: [[false, 5, 8]], hopper: [false, 5, 8] }))
      .mockResolvedValueOnce(reply({ error: "unknown command" }));
    expect((await activateToFRangesWhenDetected(request))?.enabled).toBe(false);
    expect(await activateToFRangesWhenDetected(request)).toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("rejects malformed or invalid readings and limits", async () => {
    const request = vi.fn().mockResolvedValue(reply({ status: "ok", enabled: true, modules: [[true, 3, 8]], hopper: range }));
    await expect(readToFRanges(request)).rejects.toThrow();
    await expect(saveToFRange(request, 1, 9, 8)).rejects.toThrow();
    await expect(saveToFRange(request, 0, 4, 15)).resolves.toBeUndefined();
  });

  it("reads every sensor from a maximum-size reply within the firmware buffer", async () => {
    const line = JSON.stringify({ seq: 4294967295, status: "ok", enabled: true, modules: Array(10).fill([false, 15, 15]), hopper: [false, 15, 15] });
    expect(line.length).toBeLessThanOrEqual(384);
    const result = await readToFRanges(vi.fn().mockResolvedValue({ sent: true, line }));
    expect(result?.modules).toHaveLength(10);
    expect(result?.hopper).toEqual({ tof: false, lower: 15, upper: 15 });
  });

  it("keeps successfully saved sensors and retries only failed ranges", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(reply({ status: "ok", enabled: true, modules: [range, [false, 5, 8]], hopper: range }))
      .mockResolvedValueOnce(reply({ status: "ok" }))
      .mockResolvedValueOnce(reply({ error: "write failed" }))
      .mockResolvedValueOnce(reply({ status: "ok" }));
    const calibration = createToFCalibration(request);
    await calibration.load();
    calibration.change(0, "upper", 10);
    calibration.change(1, "lower", 4);
    calibration.change(2, "lower", 4);
    expect(await calibration.save()).toBe(false);
    expect(calibration.getSnapshot().saveError).toBe(true);
    expect(isToFCalibrationDirty(calibration.getSnapshot())).toBe(true);
    expect(await calibration.save()).toBe(true);
    expect(isToFCalibrationDirty(calibration.getSnapshot())).toBe(false);
    expect(request.mock.calls.slice(1).map(([command]) => command)).toEqual([
      { setToFRange: { module: 0, lower: 5, upper: 10 } },
      { setToFRange: { module: 1, lower: 4, upper: 8 } },
      { setToFRange: { module: 1, lower: 4, upper: 8 } },
    ]);
  });

  it("keeps drafts when a read is interrupted and discards them without writing", async () => {
    const request = vi.fn().mockResolvedValue(
      reply({ status: "ok", enabled: true, modules: [range], hopper: range }),
    );
    const calibration = createToFCalibration(request);
    await calibration.load();
    calibration.change(1, "upper", 15);
    calibration.change(1, "lower", 3);
    calibration.stop();
    await calibration.load();
    expect(calibration.getSnapshot().draft?.modules[0]).toEqual({ tof: true, lower: 5, upper: 15 });
    calibration.discard();
    expect(isToFCalibrationDirty(calibration.getSnapshot())).toBe(false);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("reads live ToF distances and evaluates card presence against draft limits", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(reply({ status: "ok", muxes: [112], mm: [6, 42, null], hopperMm: 8190 }))
      .mockResolvedValueOnce(reply({ error: "unknown command" }));
    expect(await readToFReadings(request)).toEqual({ modules: [6, 42, null], hopperMm: 8190 });
    expect(await readToFReadings(request)).toBeNull();
    expect(isToFDistanceDetected(6, { tof: true, lower: 5, upper: 8 }, true)).toBe(true);
    expect(isToFDistanceDetected(9, { tof: true, lower: 5, upper: 8 }, true)).toBe(false);
    expect(isToFDistanceDetected(8190, { tof: true, lower: 5, upper: 8 }, true)).toBe(false);
    expect(isToFDistanceDetected(6, { tof: false, lower: 5, upper: 8 }, true)).toBeNull();
  });
});
