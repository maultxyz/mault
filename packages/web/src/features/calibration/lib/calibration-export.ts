import { downloadBlob } from "@/lib/download";
import {
  calibrationExportSchema,
  type CalibrationExport,
} from "@/schemas/calibration-export.schema";
import type {
  BinRoute,
  ChannelLayout,
  FeederCalibration,
  ModuleConfig,
  ToFCalibration,
} from "@magic-vault/shared";

export function buildCalibrationExport(options: {
  channelLayout: ChannelLayout;
  moduleCount: number;
  configs: ModuleConfig[];
  feederConfig: FeederCalibration;
  binRoutes: BinRoute[];
  tofCalibration?: ToFCalibration[];
}): CalibrationExport;
export function buildCalibrationExport(options: {
  channelLayout: ChannelLayout;
  moduleCount: number;
  configs: ModuleConfig[];
  feederConfig: FeederCalibration;
  binRoutes: BinRoute[];
}): CalibrationExport;
export function buildCalibrationExport({
  channelLayout,
  moduleCount,
  configs,
  feederConfig,
  binRoutes,
  tofCalibration,
}: {
  channelLayout: ChannelLayout;
  moduleCount: number;
  configs: ModuleConfig[];
  feederConfig: FeederCalibration;
  binRoutes: BinRoute[];
  tofCalibration?: ToFCalibration[];
}): CalibrationExport {
  return {
    formatVersion: 1,
    moduleCount,
    channelLayout,
    modules: configs.map((config, idx) => ({
      ...config,
      tofCalibration: tofCalibration?.[idx],
    })),
    feeder: feederConfig,
    binRoutes,
  };
}

export function parseCalibrationExport(text: string): CalibrationExport {
  return calibrationExportSchema.parse(JSON.parse(text));
}

export function downloadCalibrationExport(data: CalibrationExport): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  downloadBlob(
    blob,
    `magic-vault-calibration-${new Date().toISOString().slice(0, 10)}.json`,
  );
}
