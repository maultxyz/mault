import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildCalibrationExport,
  calibrationExportFilename,
  parseCalibrationExport,
  serializeCalibrationExport,
  type CalibrationExportInput,
} from "@magic-vault/shared";

const input: CalibrationExportInput = {
  channelLayout: "standard" as CalibrationExportInput["channelLayout"],
  moduleCount: 1,
  configs: [
    {
      moduleNumber: 1,
      calibration: {
        bottomClosed: 150,
        bottomOpen: 300,
        paddleClosed: 150,
        paddleOpen: 300,
        pusherLeft: 200,
        pusherNeutral: 300,
        pusherRight: 400,
        paddleOpenDelay: 100,
        cardSettleDelay: 250,
        pusherHoldDuration: 200,
        paddleCloseDelay: 100,
      },
    } as CalibrationExportInput["configs"][number],
  ],
  feederConfig: {
    speed: 400,
    duration: 500,
    pulseDuration: 0,
    pauseDuration: 0,
    settleDuration: 100,
    reverseSpeed: 250,
    reverseDuration: 0,
    feedRetryCount: 2,
  } as CalibrationExportInput["feederConfig"],
  binRoutes: [{ binNumber: 1, module: 1, direction: "left" } as CalibrationExportInput["binRoutes"][number]],
};

test("an exported calibration file reads back unchanged", () => {
  const exported = buildCalibrationExport(input);
  assert.deepEqual(parseCalibrationExport(serializeCalibrationExport(exported)), exported);
});

test("files that aren't a calibration export are refused", () => {
  assert.throws(() => parseCalibrationExport("not json"));
  assert.throws(() => parseCalibrationExport("{}"));
  assert.throws(() => parseCalibrationExport(JSON.stringify({ ...buildCalibrationExport(input), formatVersion: 99 })));
});

test("the file name carries the day", () => {
  assert.equal(calibrationExportFilename(new Date("2026-12-24T10:00:00Z")), "magic-vault-calibration-2026-12-24.json");
});
