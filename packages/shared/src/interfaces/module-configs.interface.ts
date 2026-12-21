import type { ToFCalibration } from "./tof-calibration.interface";

export interface ServoCalibration {
  bottomClosed: number;
  bottomOpen: number;
  paddleClosed: number;
  paddleOpen: number;
  pusherLeft: number;
  pusherNeutral: number;
  pusherRight: number;
  pusherHoldDuration: number;
  paddleCloseDelay: number;
  paddleOpenDelay: number;
}

export interface ModuleConfig {
  moduleNumber: number;
  calibration: ServoCalibration;
  tofCalibration?: ToFCalibration;
}

export type ChannelLayout = "legacy" | "standard";

export interface FeederCalibration {
  speed: number;
  duration: number;
  pulseDuration: number;
  pauseDuration: number;
  settleDuration: number;
  reverseSpeed: number;
  reverseDuration: number;
  feedRetryCount: number;
}

export type ServoName = "bottom" | "paddle" | "pusher";
