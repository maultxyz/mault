import type {
  FeederCalibration,
  ServoCalibration,
} from "../interfaces/module-configs.interface";

export const SERVO_CALIBRATION_FIELDS: (keyof ServoCalibration)[] = [
  "bottomClosed",
  "bottomOpen",
  "paddleClosed",
  "paddleOpen",
  "pusherLeft",
  "pusherNeutral",
  "pusherRight",
  "pusherHoldDuration",
  "paddleCloseDelay",
  "paddleOpenDelay",
];

export const STORED_SERVO_CALIBRATION_OPTIONAL_FIELDS: (keyof ServoCalibration)[] =
  ["paddleOpenDelay"];

export const FEEDER_CALIBRATION_FIELDS: (keyof FeederCalibration)[] = [
  "speed",
  "duration",
  "pulseDuration",
  "pauseDuration",
  "settleDuration",
  "reverseSpeed",
  "reverseDuration",
];
