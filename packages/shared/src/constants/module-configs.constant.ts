import type {
  ChannelLayout,
  FeederCalibration,
  ServoCalibration,
} from "../interfaces/module-configs.interface";

export const DEFAULT_CHANNEL_LAYOUT: ChannelLayout = "standard";

export const CHANNEL_OFFSET: Record<ChannelLayout, number> = {
  legacy: 4,
  standard: 0,
};

export const MAX_SERVO_CHANNEL_INDEX = 15;
export const SECOND_SERVO_DRIVER_MODULES = 5;
export const SORTER_MAX_MODULES_LIMIT = 10;
export const DEFAULT_SORTER_MAX_MODULES = 10;

export function firstServoDriverModulesForLayout(layout: ChannelLayout): number {
  return Math.floor((MAX_SERVO_CHANNEL_INDEX - CHANNEL_OFFSET[layout]) / 3);
}

export function clampSorterMaxModules(value: number | null | undefined): number {
  if (value == null || !Number.isFinite(value)) return DEFAULT_SORTER_MAX_MODULES;
  return Math.min(Math.max(Math.round(value), 1), SORTER_MAX_MODULES_LIMIT);
}

export function maxModulesForLayout(
  layout: ChannelLayout,
  sorterMaxModules: number | null | undefined,
): number {
  return Math.min(
    clampSorterMaxModules(sorterMaxModules),
    firstServoDriverModulesForLayout(layout) + SECOND_SERVO_DRIVER_MODULES,
  );
}

export const DEFAULT_MODULE_COUNT = 3;

export const DEFAULT_CALIBRATION: ServoCalibration = {
  bottomClosed: 305,
  bottomOpen: 268,
  paddleClosed: 305,
  paddleOpen: 268,
  pusherLeft: 268,
  pusherNeutral: 305,
  pusherRight: 342,
  pusherHoldDuration: 150,
  paddleCloseDelay: 0,
  paddleOpenDelay: 300,
};

export const DEFAULT_FEEDER_CALIBRATION: FeederCalibration = {
  speed: 277,
  duration: 3000,
  pulseDuration: 0,
  pauseDuration: 0,
  settleDuration: 500,
  reverseSpeed: 333,
  reverseDuration: 0,
  feedRetryCount: 1,
};

export const DEFAULT_TOF_CALIBRATION = {
  sensors: [
    {
      id: "tof-0",
      name: "Module 1",
      position: 0,
      enabled: true,
    },
    {
      id: "tof-1",
      name: "Module 2",
      position: 50,
      enabled: true,
    },
  ],
  referenceDistance: 100,
  calibrationDate: new Date().toISOString(),
  accuracyThreshold: 5,
};

export const DEFAULT_TOF_SENSOR_SETTINGS = {
  ledBrightness: 200,
  sensorGain: 50,
  integrationTime: 100,
  targetDistance: 100,
  calibrated: false,
};

export const FEED_RETRY_COUNT_MIN = 0;
export const FEED_RETRY_COUNT_MAX = 5;
