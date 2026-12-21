import type { SERIAL_RESET_REASONS } from "../constants/firmware.constant";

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
  | "statusDisplay";

export interface SorterDisplayStats {
  cards: number;
  cardsPerHour: number;
}

export interface SorterDisplayUpdater {
  update: (stats: SorterDisplayStats) => void;
  forget: () => void;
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
