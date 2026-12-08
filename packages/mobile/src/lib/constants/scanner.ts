import type { ScannerPauseReason, ScannerPhase, ScannerTip, ScanRemovalNoticeKind } from "@/lib/interfaces/scanner";
import type { CardScanNoticeKind } from "@/lib/interfaces/storage";

export const BIN_DATA_RETRY_MS = 5000;
export const CAPTURE_TARGET_RESOLUTION = { width: 1080, height: 1920 } as const;
export const WORKING_LONG_SIDE = 1280;
export const SCANNER_CONTROL_QR_LONG_SIDE = 960;
export const CONTROL_CARD_NOTICE_DURATION_MS = 4000;
export const CAPTURED_IMAGE_JPEG_QUALITY = 80;
export const OCR_IMAGE_JPEG_QUALITY = 90;
export const DETECTOR_SESSION_KEY = "detector";
export const MILO_SESSION_KEY = "milo";
export const SESSION_FEED_LIMIT = 500;
export const SESSION_FEED_IMAGE_LIMIT = 30;
export const RUNNING_PHASES: ScannerPhase[] = ["feeding", "capturing", "identifying", "routing"];
export const CAMERA_ASPECT_RATIO = 3 / 4;
export const NO_STORAGE_LOCATION_OPTION = "__no-storage-location__";
export const SORT_DESTINATION_OPTION = "__sort-with-rules__";
export const PAUSE_TONES = {
  user: "info",
  duplicate: "warning",
  "repack-complete": "success",
  "no-match": "info",
  "feeder-empty": "warning",
  "no-card": "warning",
  "card-missing": "warning",
  "card-stuck-in-module-one": "warning",
  "bin-full": "warning",
  "scan-limit": "warning",
  "sorter-limit": "warning",
  "collection-locked": "warning",
  "storage-unavailable": "warning",
  "feed-failed": "destructive",
  "route-failed": "destructive",
  "emergency-stop": "destructive",
  jam: "destructive",
  "save-failed": "destructive",
  "sorter-disconnected": "destructive",
  "bin-data-unavailable": "warning",
  deploy: "info",
  "control-card": "info",
  "control-card-unreadable": "destructive",
  "control-card-collection-not-found": "destructive",
  "control-card-preset-not-found": "destructive",
  "control-card-preset-wrong-game": "destructive",
  "control-card-no-collection": "destructive",
  "control-card-switch-failed": "destructive",
} as const satisfies Record<ScannerPauseReason, string>;
export const SCAN_REGION_MASK_OPACITY = 0.4;
export const SCAN_REGION_STROKE_OPACITY = 0.9;
export const SCAN_REGION_VIRTUAL_HEIGHT = 1000;
export const SVG_MASK_SHOW = "#ffffff";
export const SVG_MASK_HIDE = "#000000";
export const LIVE_DETECTION_INTERVAL_MS = 300;
export const LIVE_OUTLINE_SMOOTHING_MS = 160;
export const MOBILE_HAND_SCAN_STABLE_TICKS = 2;
export const LIVE_OUTLINE_DEADBAND_RATIO = 0.012;
export const LIVE_OUTLINE_MISSES_BEFORE_HIDE = 2;
export const LIVE_DETECTION_PAUSED_PHASES: ScannerPhase[] = ["loading-models", "capturing", "identifying", "error"];

export const ANY_SET_OPTION = "any";
export const CARD_SET_PICKER_LIMIT = 100;

export const SCAN_REMOVAL_NOTICE_DURATION_MS = 3000;

export const SCAN_REMOVAL_NOTICE_TONES = {
  "no-match": "info",
  "lookup-failed": "destructive",
  removed: "success",
} as const satisfies Record<ScanRemovalNoticeKind, string>;

export const CARD_SCAN_NOTICE_TONES = {
  checked: "success",
  "already-checked": "info",
  "not-listed": "warning",
  "no-match": "info",
  failed: "destructive",
} as const satisfies Record<CardScanNoticeKind, string>;
export const BATCH_CAPTURE_TARGET_RESOLUTION = { width: 3024, height: 4032 } as const;
export const BATCH_WORKING_LONG_SIDE = 2560;
export const BATCH_PHOTO_JPEG_QUALITY = 70;
export const BATCH_SCAN_LABEL_RADIUS = 10;
export const BATCH_SCAN_THUMBNAIL_WIDTH = 44;
export const TORCH_DEFAULT_STRENGTH_PERCENT = 100;
export const TORCH_MIN_STRENGTH_PERCENT = 10;
export const TORCH_STRENGTH_STEP_PERCENT = 10;
export const LIVE_FRAME_TARGET_RESOLUTION = { width: 480, height: 640 } as const;
export const LIVE_FRAME_TIMEOUT_MS = 1500;
export const BATCH_SCAN_CORRECTION_SHEET_MAX_HEIGHT_RATIO = 0.9;
export const CAMERA_MOUNT_SETTLE_MS = 400;

export const SCAN_SAVED_STATUS_MS = 3000;
export const SCAN_MODEL_DOWNLOAD_PROGRESS_STEP_PERCENT = 10;
export const SCAN_MODEL_WARM_DELAY_MS = 2000;
export const LIVE_DETECTION_MIN_GAP_MS = 120;

export const ANNOUNCED_SCANNER_PHASES: ScannerPhase[] = ["idle", "ready", "paused", "error"];

export const SCANNER_TIPS: ScannerTip[] = [
  { key: "holdCard", icon: "camera" },
  { key: "photoScan", icon: "multiCard" },
  { key: "qrCode", icon: "qrCode" },
  { key: "sorter", icon: "sorter" },
];
export const NOT_FOIL_OPTION_VALUE = "";
