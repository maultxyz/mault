import type {
  FeederCalibration,
  ModuleConfig,
  ServoCalibration,
} from "./module-configs.interface";
import type { SerialReply } from "./serial-session.interface";

export interface StoredCalibration {
  channelOffset: number;
  dirty: boolean;
  modules: ModuleConfig[];
  feeder: FeederCalibration;
}

export type StoredCalibrationRead =
  | { status: "unsupported" }
  | { status: "empty" }
  | { status: "stored"; calibration: StoredCalibration };

export type CalibrationSource = "app" | "device";

export interface CalibrationDifference {
  moduleNumber: number | null;
  field: keyof ServoCalibration | keyof FeederCalibration;
  appValue: number;
  deviceValue: number;
}

export interface CalibrationConflict {
  deviceName: string;
  differences: CalibrationDifference[];
}

export interface DeviceCalibration {
  modules: ModuleConfig[];
  feeder: FeederCalibration;
}

export type StoredCalibrationRequest = (
  command: object,
) => Promise<SerialReply | null>;
