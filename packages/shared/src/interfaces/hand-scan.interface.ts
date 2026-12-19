import type { SharpnessBaseline } from "./scan-identify.interface";
import type { CardContour } from "./scanner.interface";

export type CardFingerprint = Float32Array;

export interface HandScanObservation {
  contour: CardContour | null;
  frameWidth: number;
  frameHeight: number;
  sharpness?: number | null;
  fingerprintAt: (contour: CardContour) => CardFingerprint;
  canCapture: boolean;
  now?: number;
}

export interface HandScanCapture {
  expectsDifferentCard: boolean;
}

export interface SeenCard {
  contour: CardContour;
  fingerprint: CardFingerprint;
}

export interface HandScanCardTracker {
  update: (observation: HandScanObservation) => HandScanCapture | null;
  acceptCurrentCard: () => void;
  isWaitingForStillCard: () => boolean;
  holdStillProgress: () => number;
  needsFastObservation: (now?: number) => boolean;
  reset: () => void;
}

export interface HandScanCardTrackerOptions {
  sharpnessBaseline?: SharpnessBaseline;
}
