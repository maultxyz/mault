import type { ScanTimingStage } from "../interfaces/scan-timing.interface";

export const SCAN_TIMING_PATH = "/scan-timings";
export const SCAN_TIMING_RECORD_LIMIT = 500;
export const SCAN_TIMING_SPAN_LIMIT = 128;
export const SCAN_TIMING_ORG_LIMIT = 20;
export const SCAN_TIMING_MAX_DURATION_MS = 7 * 24 * 60 * 60 * 1_000;
export const SCAN_TIMING_STAGES: readonly ScanTimingStage[] = [
  "feed",
  "documentScanner",
  "cardLanding",
  "captureAndSettle",
  "decode",
  "detectCorners",
  "dewarpAndEncode",
  "detectAndDewarp",
  "embedding",
  "imageSearch",
  "ocrAndTextSearch",
  "identify",
  "readControl",
  "foilNudge",
  "plan",
  "route",
  "persist",
  "pauseOrRefresh",
];

export const SCAN_TIMING_BODY_MAX_BYTES = 32_768;
