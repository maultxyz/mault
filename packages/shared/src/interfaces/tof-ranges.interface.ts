import type { SerialRequestResult } from "./serial-session.interface";

export interface ToFRange {
  tof: boolean;
  lower: number;
  upper: number;
}

export interface ToFRanges {
  enabled: boolean;
  modules: ToFRange[];
  hopper: ToFRange;
}

export type ToFRangeRequest = (command: object, timeoutMs?: number) => Promise<SerialRequestResult>;

export interface ToFCalibrationSnapshot {
  status: "loading" | "ready" | "unsupported" | "error";
  saved: ToFRanges | null;
  draft: ToFRanges | null;
  saving: boolean;
  saveError: boolean;
}

export interface ToFReadings {
  modules: (number | null)[];
  hopperMm: number | null;
}

export interface ToFSensorReading {
  mm: number | null;
  detected: boolean | null;
}

export interface ToFCalibrationPanelProps {
  snapshot: ToFCalibrationSnapshot;
  moduleCount: number;
  disabled: boolean;
  onChange: (module: number, field: "lower" | "upper", value: number) => void;
  onRetry: () => void;
  monitoredModules?: readonly number[];
  sensorReadings?: Readonly<Record<number, ToFSensorReading | undefined>>;
  canMonitor?: boolean;
  onToggleMonitor?: (module: number) => void;
}
