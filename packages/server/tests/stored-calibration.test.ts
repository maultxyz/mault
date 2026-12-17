import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_CALIBRATION,
  DEFAULT_FEEDER_CALIBRATION,
  diffCalibration,
  isStoredCalibrationInSync,
  readStoredCalibration,
} from "@magic-vault/shared";

const storedFeeder = { ...DEFAULT_FEEDER_CALIBRATION, speed: 290 };
const storedModule = { ...DEFAULT_CALIBRATION, pusherLeft: 260 };

function sorterReplies(summary: object) {
  return async (command: object) => {
    const key = (command as { getStoredConfig: unknown }).getStoredConfig;
    if (key === true) return summary as Record<string, unknown>;
    if (key === "feeder") return { feeder: storedFeeder };
    return { ...storedModule };
  };
}

test("readStoredCalibration reads the summary, each module and the feeder", async () => {
  const read = await readStoredCalibration(
    sorterReplies({ stored: true, modules: 2, channelOffset: 0, dirty: false }),
    2,
  );
  assert.equal(read.status, "stored");
  if (read.status !== "stored") return;
  assert.equal(read.calibration.modules.length, 2);
  assert.deepEqual(read.calibration.feeder, {
    speed: 290,
    duration: DEFAULT_FEEDER_CALIBRATION.duration,
    pulseDuration: DEFAULT_FEEDER_CALIBRATION.pulseDuration,
    pauseDuration: DEFAULT_FEEDER_CALIBRATION.pauseDuration,
    settleDuration: DEFAULT_FEEDER_CALIBRATION.settleDuration,
    reverseSpeed: DEFAULT_FEEDER_CALIBRATION.reverseSpeed,
    reverseDuration: DEFAULT_FEEDER_CALIBRATION.reverseDuration,
  });
});

test("readStoredCalibration reports old firmware as unsupported and empty storage as empty", async () => {
  assert.deepEqual(await readStoredCalibration(async () => ({ error: "unknown command" }), 3), {
    status: "unsupported",
  });
  assert.deepEqual(await readStoredCalibration(sorterReplies({ stored: false }), 3), { status: "empty" });
});

test("diffCalibration lists only the settings that differ and ignores the feed retry count", async () => {
  const read = await readStoredCalibration(
    sorterReplies({ stored: true, modules: 1, channelOffset: 0, dirty: false }),
    1,
  );
  if (read.status !== "stored") throw new Error("expected stored calibration");
  const app = {
    modules: [{ moduleNumber: 1, calibration: DEFAULT_CALIBRATION }],
    feeder: { ...DEFAULT_FEEDER_CALIBRATION, feedRetryCount: 4 },
  };
  const differences = diffCalibration(app, read.calibration, 1);
  assert.deepEqual(
    differences.map((d) => [d.moduleNumber, d.field, d.appValue, d.deviceValue]),
    [
      [1, "pusherLeft", DEFAULT_CALIBRATION.pusherLeft, 260],
      [null, "speed", DEFAULT_FEEDER_CALIBRATION.speed, 290],
    ],
  );
  assert.equal(isStoredCalibrationInSync(differences, read.calibration, 0), false);
  assert.equal(isStoredCalibrationInSync([], read.calibration, 0), true);
  assert.equal(isStoredCalibrationInSync([], read.calibration, 4), false);
});
