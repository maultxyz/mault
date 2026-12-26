import type { SharpnessBaseline } from "./scan-identify.interface";
import type { CardContour, ScanRegion } from "./scanner.interface";

export type PhoneCameraMessageKind =
  | "camera_ready"
  | "camera_left"
  | "capture_requested"
  | "capture_response"
  | "desktop_disconnected"
  | "scan_region_updated";

export interface PhoneCameraMessage {
  kind: PhoneCameraMessageKind;
  requestId?: string;
  imageDataUrl?: string;
  imageIsStoredOnServer?: boolean;
  capturesWhenCardSettles?: boolean;
  maxCardSettleWaitMs?: number;
  scanRegion?: ScanRegion;
}

export interface PhoneCameraCardObservation {
  cardPresent: boolean;
  contour: CardContour | null;
  frameLongSidePx: number;
  sharpness?: number | null;
}

export interface WaitUntilCardSettlesOptions {
  observeCard: () => Promise<PhoneCameraCardObservation | null>;
  maxWaitMs: number;
  minimumWaitMs?: number;
  isCancelled?: () => boolean;
  minimumGapBetweenObservationsMs?: number;
  sharpnessBaseline?: SharpnessBaseline;
}

export interface ObservedCardFrame<Frame> {
  frame: Frame;
  observation: PhoneCameraCardObservation;
}

export interface CaptureStillCardFrameOptions<Frame> {
  observeFrame: () => Promise<ObservedCardFrame<Frame>>;
  releaseFrame: (frame: Frame) => void;
  minimumWaitMs: number;
  stillCardTimeoutMs: number;
  minimumGapBetweenObservationsMs?: number;
  sharpnessBaseline?: SharpnessBaseline;
}
