import { Platform } from "react-native";
import type { ScanSaveState, ScanSecondAttemptReason } from "@magic-vault/shared";
import type { IconName } from "@/lib/interfaces/ui";
import type { SavedCameraTuning, ScannerPauseReason, ScannerPhase, ScannerTip, ScanRemovalNoticeKind } from "@/lib/interfaces/scanner";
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
  "second-attempt-unidentified": "warning",
  "second-attempt-ambiguous": "warning",
  "repack-complete": "success",
  "order-sort-not-on-list": "warning",
  "order-sort-extra-copy": "warning",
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
  "identify-failed": "destructive",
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
export const SECOND_ATTEMPT_PAUSE_REASONS = {
  unidentified: "second-attempt-unidentified",
  ambiguous: "second-attempt-ambiguous",
} as const satisfies Record<ScanSecondAttemptReason, ScannerPauseReason>;
export const SECOND_ATTEMPT_PAUSE_REASON_VALUES: readonly ScannerPauseReason[] = Object.values(
  SECOND_ATTEMPT_PAUSE_REASONS,
);
export const SCAN_REGION_MASK_OPACITY = 0.4;
export const SCAN_REGION_STROKE_OPACITY = 0.9;
export const SCAN_REGION_VIRTUAL_HEIGHT = 1000;
export const SVG_MASK_SHOW = "#ffffff";
export const SVG_MASK_HIDE = "#000000";
export const LIVE_DETECTION_INTERVAL_MS = 300;
export const LIVE_OUTLINE_SMOOTHING_MS = 160;
export const MOBILE_HAND_SCAN_STILL_MS = 450;
export const MOBILE_HAND_SCAN_MAX_QUEUED_CARDS = 2;
export const HAND_SCAN_QUEUEING_PHASES: ScannerPhase[] = ["capturing", "identifying", "routing"];
export const LIVE_OUTLINE_DEADBAND_RATIO = 0.012;
export const LIVE_OUTLINE_MISSES_BEFORE_HIDE = 2;
export const LIVE_DETECTION_PAUSED_PHASES: ScannerPhase[] = ["loading-models", "capturing", "identifying", "error"];
export const HAND_SCAN_LIVE_DETECTION_PAUSED_PHASES: ScannerPhase[] = ["loading-models", "error"];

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
export const BATCH_SCAN_PHOTO_MAX_HEIGHT_RATIO = 0.42;
export const BATCH_SCAN_CARD_SHEET_IMAGE_WIDTH = 120;
export const TORCH_DEFAULT_STRENGTH_PERCENT = 100;
export const TORCH_MIN_STRENGTH_PERCENT = 10;
export const TORCH_STRENGTH_STEP_PERCENT = 10;
export const LIVE_FRAME_TARGET_RESOLUTION = { width: 480, height: 640 } as const;
export const SCAN_FRAME_TARGET_RESOLUTION = { width: 960, height: 1280 } as const;
export const LIVE_FRAME_TIMEOUT_MS = 1500;
export const BATCH_SCAN_CORRECTION_SHEET_MAX_HEIGHT_RATIO = 0.9;
export const CAMERA_MOUNT_SETTLE_MS = 400;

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

export const CAMERA_CONTROL_SIZE = Platform.OS === "android" ? 48 : 44;
export const CAMERA_SESSION_CHIP_HEIGHT = 36;
export const CAMERA_SESSION_CHIP_HIT_SLOP = (CAMERA_CONTROL_SIZE - CAMERA_SESSION_CHIP_HEIGHT) / 2;
export const CAMERA_STATUS_MIN_WIDTH = 120;
export const CAMERA_NOTICE_STACK_VISIBLE_LIMIT = 2;
export const SCAN_RESULT_PANEL_ART_WIDTH = 52;
export const SCAN_TABLET_SIDE_PANEL_WIDTH = 360;
export const SCAN_TABLET_CONTROLS_WIDTH = 320;
export const SCAN_RESULT_PANEL_DISMISS_DISTANCE = 96;
export const SCAN_RESULT_PANEL_DISMISS_VELOCITY = 800;
export const SCAN_RESULT_PANEL_SWIPE_ACTIVATION_OFFSET = 16;
export const SCAN_RESULT_PANEL_SWIPE_FAIL_OFFSET = 12;
export const SCAN_RESULT_PANEL_DISMISS_MS = 180;
export const SCAN_RESULT_ALTERNATIVE_ART_WIDTH = 40;
export const HOLD_STILL_TRACK_OPACITY = 0.35;
export const HOLD_STILL_PULSE_MS = 600;
export const HOLD_STILL_PULSE_MIN_OPACITY = 0.45;
export const IDENTIFYING_PHASES: ScannerPhase[] = ["capturing", "identifying"];
export const SORTER_MOVING_PHASES: ScannerPhase[] = ["feeding", "capturing", "identifying", "routing"];
export const SCAN_SAVE_STATE_ICONS = {
  saving: "upload",
  saved: "success",
  queued: "offline",
  failed: "error",
  notSaved: "info",
  removed: "trash",
  inPile: "multiCard",
} as const satisfies Record<ScanSaveState, IconName>;

export const SESSION_STORY_MIN_HEIGHT = 320;
export const SESSION_STORY_STEP_HEIGHT = 4;
export const SESSION_STORY_BAR_HEIGHT = 8;
export const SESSION_STORY_SWATCH_SIZE = 40;
export const SESSION_STORY_FADE_MS = 250;
export const SESSION_STORY_SLIDE_ICONS = {
  intro: "sparkles",
  total: "multiCard",
  unique: "layout",
  set: "trophy",
  rarity: "stamp",
  color: "palette",
  mvp: "crown",
  value: "coins",
  speed: "clock",
} as const;
export const SESSION_RECAP_ROUTE = "/session-recap";
export const SESSION_RECAP_DISPLAY_FONT_SIZE = 88;
export const SESSION_RECAP_TITLE_FONT_SIZE = 44;
export const SESSION_RECAP_PREVIOUS_ZONE_RATIO = 0.3;
export const SESSION_RECAP_HOLD_DELAY_MS = 180;
export const SESSION_RECAP_CLOSE_SWIPE_DISTANCE = 120;
export const SESSION_RECAP_COUNT_DURATION_MS = 1100;
export const SESSION_RECAP_MESH_TURN_MS = 32000;
export const SESSION_RECAP_MESH_SCALE = 1.8;
export const SESSION_RECAP_MESH_FADE_MS = 450;
export const SESSION_RECAP_STAGGER_MS = 140;
export const SESSION_RECAP_BAR_FILL_MS = 700;
export const SESSION_RECAP_ICON_SIZE = 64;
export const SESSION_RECAP_SCRIM = "rgba(0, 0, 0, 0.3)";
export const SESSION_RECAP_TEXT_SHADOW = {
  textShadowColor: "rgba(0, 0, 0, 0.35)",
  textShadowOffset: { width: 0, height: 2 },
  textShadowRadius: 12,
} as const;
export const SESSION_RECAP_MESH_BLOBS = [
  { cx: "15%", cy: "15%" },
  { cx: "85%", cy: "10%" },
  { cx: "10%", cy: "95%" },
  { cx: "90%", cy: "85%" },
] as const;
export const FILE_URI_SCHEME_PATTERN = /^file:\/\//;
export const BATCH_SCAN_PHOTO_MIME_TYPE = "image/*";

export const CAMERA_ZOOM_NEUTRAL = 1;
export const CAMERA_ZOOM_MAX = 5;
export const CAMERA_ZOOM_STEP = 0.1;
export const CAMERA_LENS_POSITION_STEP = 0.01;
export const CAMERA_FOCUS_POINT_CENTER = 0.5;
export const PRINTING_CHECK_MATCHES_NEEDED = 1;
export const PRINTING_CHECK_VISIBLE_OPTIONS_MAX = 60;
export const DEFAULT_CAMERA_TUNING: SavedCameraTuning = { zoom: null, isFocusLocked: false, lensPosition: null };
