import type { BinRoute } from "./bin-routes.interface";
import type { ChannelLayout, FeederCalibration, ModuleConfig, ServoCalibration } from "./module-configs.interface";

export interface CalibrationExportInput {
  channelLayout: ChannelLayout;
  moduleCount: number;
  configs: ModuleConfig[];
  feederConfig: FeederCalibration;
  binRoutes: BinRoute[];
}

export interface CalibrationDebugParams extends CalibrationExportInput {
  feederStopPulse: number | null;
  firmwareVersion: string | null;
  board: string | null;
}

export interface ModuleConfigAuditEntry {
  guid: string;
  moduleNumber: number;
  calibration: ServoCalibration;
  createdAt: string;
}

export interface FeederConfigAuditEntry {
  guid: string;
  calibration: FeederCalibration;
  createdAt: string;
}
