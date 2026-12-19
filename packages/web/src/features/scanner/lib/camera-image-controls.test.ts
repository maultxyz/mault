import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyTrackImageControl,
  loadSavedImageControls,
  saveImageControl,
  trackImageControlRanges,
} from "./camera-image-controls";

vi.mock("@/features/scanner/lib/pi-camera", () => ({ piCameraUrl: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ getAuthHeaders: vi.fn() }));

const exposureRange = { min: 1, max: 5000, step: 1 };

function webcamTrack(
  capabilities: Record<string, unknown>,
  settings: Record<string, unknown> = {},
) {
  return {
    getCapabilities: () => capabilities,
    getSettings: () => settings,
    applyConstraints: vi.fn().mockResolvedValue(undefined),
  };
}

describe("camera image controls", () => {
  beforeEach(() => localStorage.clear());

  it("offers only controls the webcam can set by hand", () => {
    const track = webcamTrack({
      exposureMode: ["continuous", "manual"],
      exposureTime: exposureRange,
      whiteBalanceMode: ["continuous"],
      colorTemperature: { min: 2000, max: 6500, step: 10 },
    });
    expect(
      trackImageControlRanges(track as unknown as MediaStreamTrack),
    ).toEqual({ exposure: exposureRange, whiteBalance: null });
  });

  it("locks at the value automatic mode last chose", async () => {
    const track = webcamTrack(
      { exposureMode: ["continuous", "manual"], exposureTime: exposureRange },
      { exposureTime: 156 },
    );
    await expect(
      applyTrackImageControl(
        track as unknown as MediaStreamTrack,
        "exposure",
        "lock",
      ),
    ).resolves.toBe(156);
    expect(track.applyConstraints).toHaveBeenCalledWith({
      advanced: [{ exposureMode: "manual", exposureTime: 156 }],
    });
  });

  it("reports the value the camera applied when it differs from the request", async () => {
    const settings: Record<string, unknown> = { exposureTime: 156 };
    const track = webcamTrack(
      { exposureMode: ["continuous", "manual"], exposureTime: exposureRange },
      settings,
    );
    track.applyConstraints.mockImplementation(async () => {
      settings.exposureTime = 625;
    });
    await expect(
      applyTrackImageControl(
        track as unknown as MediaStreamTrack,
        "exposure",
        400,
      ),
    ).resolves.toBe(625);
  });

  it("returns to automatic mode", async () => {
    const track = webcamTrack({
      whiteBalanceMode: ["continuous", "manual"],
      colorTemperature: { min: 2000, max: 6500, step: 10 },
    });
    await expect(
      applyTrackImageControl(
        track as unknown as MediaStreamTrack,
        "whiteBalance",
        "auto",
      ),
    ).resolves.toBeNull();
    expect(track.applyConstraints).toHaveBeenCalledWith({
      advanced: [{ whiteBalanceMode: "continuous" }],
    });
  });

  it("keeps a locked value per camera and forgets it when automatic", () => {
    const ranges = { exposure: exposureRange, whiteBalance: null };
    saveImageControl("webcam", "exposure", 156);
    expect(loadSavedImageControls("webcam", ranges)).toEqual({
      exposure: 156,
      whiteBalance: null,
    });
    expect(loadSavedImageControls("other", ranges).exposure).toBeNull();
    saveImageControl("webcam", "exposure", null);
    expect(loadSavedImageControls("webcam", ranges).exposure).toBeNull();
  });
});
