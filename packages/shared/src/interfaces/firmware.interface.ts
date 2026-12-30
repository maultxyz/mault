import type {
  SERIAL_RESET_REASONS,
  SORTER_WIFI_UPDATE_STATES,
} from "../constants/firmware.constant";

export type FirmwareFeature =
  | "pipelinedFeed"
  | "feederRollback"
  | "storedCalibration"
  | "paddleOpenDelay"
  | "wifiRemote"
  | "retractCard"
  | "moduleDetection"
  | "emergencyStop"
  | "ledStrips"
  | "ledEffects"
  | "sensorCheckedCommands"
  | "sorterName"
  | "moduleOneClearEvent"
  | "overlappingRoutes"
  | "cardSettleDelay"
  | "wifiFirmwareUpdate";

export type SorterWifiUpdateState = (typeof SORTER_WIFI_UPDATE_STATES)[number];

export interface SorterWifiUpdateStatus {
  state: SorterWifiUpdateState;
  progress: number;
  error: string | null;
}

export interface SorterDiagnostics {
  servoWriteFailures: number;
  servoWritesDropped: number;
  abnormalResets: number;
  safeBoot: boolean;
  cloudRepliesDropped: number | null;
  freeHeap: number | null;
  minFreeHeap: number | null;
}

export type RetractCardOutcome = "retracted" | "rollback_off" | "failed";

export type SerialResetReason = (typeof SERIAL_RESET_REASONS)[number];

export interface FirmwareRelease {
  version: string;
  publishedAt: string;
}

export type FirmwareLedChannel = "red" | "green" | "blue" | "white";

export interface FirmwareLedState extends Record<FirmwareLedChannel, number> {
  on: boolean;
  brightness: number;
}

export interface SorterLedState {
  isOn: boolean;
  brightness: number;
}

export interface SorterLedWish {
  manualOverride: boolean | null;
  isScanning: boolean;
  lightsWhileScanning: boolean;
}

export interface FirmwareLedUpdate extends Partial<FirmwareLedState> {
  strip: number;
  led?: number;
}
