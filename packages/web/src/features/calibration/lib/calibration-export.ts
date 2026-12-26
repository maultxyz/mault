import { downloadBlob } from "@/lib/download";
import {
  calibrationExportFilename,
  serializeCalibrationExport,
  type CalibrationExport,
} from "@magic-vault/shared";

export function downloadCalibrationExport(data: CalibrationExport): void {
  const blob = new Blob([serializeCalibrationExport(data)], {
    type: "application/json",
  });
  downloadBlob(blob, calibrationExportFilename(new Date()));
}
