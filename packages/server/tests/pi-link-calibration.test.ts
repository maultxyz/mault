import assert from "node:assert/strict";
import { test } from "node:test";
import { piLinkCalibrationDeviceEdit, piLinkCalibrationDeviceRoute } from "../src/lib/pi-link-calibration";

const bound = "11111111-2222-3333-4444-555555555555";
const other = "99999999-2222-3333-4444-555555555555";

test("a Pi can only reach calibration routes of its own sorter", () => {
  assert.equal(piLinkCalibrationDeviceRoute("GET", `/${bound}/modules`, bound)?.writes, false);
  assert.equal(piLinkCalibrationDeviceRoute("PUT", `/${bound}/modules/2`, bound)?.writes, true);
  assert.equal(piLinkCalibrationDeviceRoute("POST", `/${bound}/feeder/history/${other}/revert`, bound)?.writes, true);
  assert.equal(piLinkCalibrationDeviceRoute("PUT", `/${other}/modules/2`, bound), null);
  assert.equal(piLinkCalibrationDeviceRoute("DELETE", `/${bound}`, bound), null);
  assert.equal(piLinkCalibrationDeviceRoute("POST", `/${bound}/sorter-link`, bound), null);
  assert.equal(piLinkCalibrationDeviceRoute("GET", `/${bound}/modules/../../billing`, bound), null);
});

test("device edits from a Pi keep calibration fields and drop name, sorter id and setup resets", () => {
  assert.deepEqual(
    piLinkCalibrationDeviceEdit({
      name: "Renamed",
      hardwareId: "OTHER",
      scanRegion: { coverage: 80, offsetX: 0, offsetY: 0 },
      setupCompleted: false,
      flipCamera: true,
    }),
    { scanRegion: { coverage: 80, offsetX: 0, offsetY: 0 }, flipCamera: true },
  );
  assert.deepEqual(piLinkCalibrationDeviceEdit({ setupCompleted: true }), { setupCompleted: true });
  assert.deepEqual(piLinkCalibrationDeviceEdit(null), {});
});
