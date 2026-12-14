import type { ScanRegion } from "../interfaces/scanner.interface";

export const DEFAULT_SCAN_REGION: ScanRegion = {
  coverage: 0.85,
  offsetX: 0,
  offsetY: 0,
};

export const DEFAULT_CAPTURE_SETTLE_DELAY_MS = 500;

export const DEFAULT_MATCHES_NEEDED = 1;

export const DEFAULT_CHECK_BOTH_ORIENTATIONS = true;

export const OCR_CROP_WIDTH = 630;
export const OCR_CROP_HEIGHT = 880;
export const CONSENSUS_RETRY_BUDGET = 3;
export const CONSECUTIVE_UNMATCHED_SCANS_BEFORE_PAUSE = 2;
export const CONSENSUS_MAX_VOTE_DISTANCE = 0.7;
export const CARD_DETECTION_RETRY_TIMEOUT_MS = 1000;
export const CARD_DETECTION_RETRY_INTERVAL_MS = 100;

export const CARD_SETTLE_STABLE_TICKS = 2;
export const CARD_SETTLE_MAX_CORNER_SHIFT_RATIO = 0.02;
export const CARD_SETTLE_POLL_INTERVAL_MS = 80;
export const DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS = 500;
export const PHONE_CAMERA_CARD_SETTLE_MIN_GAP_MS = 40;
export const PHONE_CAMERA_CAPTURE_MAX_BYTES = 8 * 1024 * 1024;
export const PHONE_CAMERA_CAPTURE_FORM_FIELD = "image";

export const PREFERRED_ORIENTATION_MAX_DISTANCE = 0.3;
export const CARD_BACK_MAX_DISTANCE = 0.3;

export const IDENTIFY_REQUEST_TIMEOUT_MS = 20_000;
export const IDENTIFY_REQUEST_RETRY_DELAYS_MS = [300, 1000];
export const RESOLVED_GAME_KEY_FORM_FIELD = "resolvedGameKey";
export const SCAN_SCOPE_GAME_KEY_FORM_FIELD = "scanScopeGameKey";
export const SCAN_SCOPE_LANG_FORM_FIELD = "scanScopeLang";
export const OCR_READOUTS_FORM_FIELD = "ocrReadouts";
export const OCR_READOUTS_GAME_KEY_FORM_FIELD = "ocrReadoutsGameKey";
export const OCR_READOUT_TEXT_MAX_LENGTH = 1000;
export const OCR_READOUT_MAX_REGIONS = 32;

export const HAND_SCAN_STABLE_TICKS = 3;
export const HAND_SCAN_REMOVAL_TICKS = 2;
export const HAND_SCAN_MAX_CORNER_SHIFT_RATIO = 0.02;
export const HAND_SCAN_REARM_SHIFT_RATIO = 0.12;

export const OUTLINE_SMOOTHING_MS = 90;
export const OUTLINE_FADE_MS = 140;
export const OUTLINE_SNAP_OPACITY = 0.05;
export const OUTLINE_SETTLED_PX = 0.5;

export const PRINTING_SCORE_SET_CODE_MAX_LENGTH = 64;
export const PRINTING_SCORE_CARD_ID_MAX_LENGTH = 1024;

export const SCAN_REGION_COVERAGE_MIN = 0.1;
export const SCAN_REGION_OFFSET_LIMIT = 0.45;
