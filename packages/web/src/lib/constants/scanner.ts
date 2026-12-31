import type {
  SorterLimitReason,
  StationAttentionFix,
  StationAttentionKind,
  StationStatus,
} from "@/lib/interfaces/stations";
import { PI_SCAN_SESSION_PATH } from "@magic-vault/shared";
import {
  CAMERA_EXPOSURE_STORAGE_KEY,
  CAMERA_WHITE_BALANCE_STORAGE_KEY,
} from "@/lib/constants/storage-keys";
import type { CameraResolution, ContourCornerName } from "@/lib/interfaces/scanner";
import { ALL_CARDS_QUERY } from "@/lib/constants/card-filters";
import { CARD_REVIEW_SEARCH_PARAM } from "@/lib/constants/cards";
import { collectionViewPath } from "@/lib/constants/collections";
import {
  type CollectionCardsQuery,
  type PiScanSessionState,
  type ScannerStatus,
  EMPTY_CARD_FILTERS,
  IDENTIFY_REQUEST_TIMEOUT_MS,
} from "@magic-vault/shared";
import type { ApiPostFormOptions } from "@/lib/interfaces/api-client";
import { runtimeEnv } from "@/lib/runtime-env";
import type { HotkeyId } from "@/lib/interfaces/hotkeys";
import type { DesktopScannerIcon, ScanSaveState } from "@magic-vault/shared";
import type { FeatureFlagKey } from "@magic-vault/shared";
import type {
  FeederCardSetup,
  FeederScanLaneState,
  FlatbedPlacement,
  FlatbedScanStep,
  OnnxExecutionProviderPreference,
  SessionStorageBatchStart,
} from "@/lib/interfaces/scanner";
import {
  CORNER_DETECTOR_MODEL,
  MAX_CONNECTED_SORTERS,
  MILO_MODEL,
  PADDLE_OCR_DETECTION_MODEL,
  PADDLE_OCR_DICTIONARY,
  PADDLE_OCR_RECOGNITION_MODEL,
  type PinnedModel,
} from "@magic-vault/shared";
import type { VisionModelDownloadGroup } from "@/lib/interfaces/scanner";
import {
  IconCircleCheck,
  IconCircleX,
  IconCloudOff,
  IconInfoCircle,
  IconTrash,
  IconCards,
  IconUpload,
  IconArrowBarToDown,
  IconBolt,
  IconPlayerPause,
  IconPlayerPlay,
  type Icon,
} from "@tabler/icons-react";

export const SCANNABLE_STATUSES: ScannerStatus[] = [
  "scanning",
  "no-match",
  "duplicate",
];

export const SESSION_TIMER_RUNNING_STATUSES: ScannerStatus[] = [
  "scanning",
  "settling",
  "searching",
  "captured",
  "duplicate",
  "no-match",
];

export const PAUSE_WHEN_HIDDEN_STATUSES: ScannerStatus[] = [
  "scanning",
  "settling",
  "searching",
  "captured",
  "duplicate",
  "no-match",
];

export const MTG_ASPECT_RATIO = 2.5 / 3.5;
export const UNMATCHED_VIEW_PARAM = "unmatched";
export const UNMATCHED_CARD_PARAM = "unmatchedCard";
export const PHONE_CAMERA_JPEG_QUALITY = 0.85;
export const CATCH_ALL_BIN = 7;

export const PI_SCAN_CARD_EVENTS = [
  "card_added",
  "unmatched_added",
  "card_removed",
  "cards_removed",
  "unmatched_removed",
] as const;

export const STALE_DEVICE_THRESHOLD_DAYS = 30;
export const STALE_DEVICE_ACKNOWLEDGED_STORAGE_KEY_PREFIX = "mault:stale-device-acknowledged:";

export const CAMERA_IDEAL_WIDTH = 1920;
export const CAMERA_IDEAL_HEIGHT = 1080;
export const CAMERA_STANDARD_RESOLUTION: CameraResolution = {
  width: CAMERA_IDEAL_WIDTH,
  height: CAMERA_IDEAL_HEIGHT,
};
export const CAMERA_FULL_RESOLUTION_PHOTO_RESOLUTION: CameraResolution = {
  width: 3840,
  height: 2160,
};
export const LIVE_SCAN_FRAME_MAX_EDGE = CAMERA_IDEAL_WIDTH;
export const CAMERA_BUSY_RETRY_DELAYS_MS = [150, 400, 800];
export const CAMERA_FALLBACK_RESOLUTIONS = [
  { width: 1280, height: 720 },
  { width: 640, height: 480 },
];
export const CAMERA_BUSY_ERROR_NAMES = new Set(["NotReadableError", "AbortError"]);
export const PI_CAMERA_BASE = "/api/pi-camera";
export const PI_CAMERA_DEVICE_ID = "pi-webcam";
export const PI_CAMERA_WIDTH = CAMERA_IDEAL_WIDTH;
export const PI_CAMERA_HEIGHT = CAMERA_IDEAL_HEIGHT;
export const PI_CAMERA_LABEL = "USB Live camera";
export const CAMERA_IMAGE_CONTROL_KEYS = ["exposure", "whiteBalance"] as const;
export const CAMERA_IMAGE_CONTROL_TRACK_FIELDS = {
  exposure: { mode: "exposureMode", value: "exposureTime" },
  whiteBalance: { mode: "whiteBalanceMode", value: "colorTemperature" },
} as const;
export const CAMERA_IMAGE_CONTROL_STORAGE_KEYS = {
  exposure: CAMERA_EXPOSURE_STORAGE_KEY,
  whiteBalance: CAMERA_WHITE_BALANCE_STORAGE_KEY,
} as const;
export const CAMERA_IMAGE_CONTROLS_WITHOUT_RANGES = {
  exposure: null,
  whiteBalance: null,
} as const;
export const CAMERA_EXPOSURE_UNITS_PER_MILLISECOND = 10;
export const CAMERA_EXPOSURE_SLIDER_STEPS = 200;
export const CAMERA_EXPOSURE_SLIDER_MIN_VALUE = 1;
export const PI_SERIAL_OPEN_TIMEOUT_MS = 8000;

export const IDLE_PI_SCAN_SESSION: PiScanSessionState = {
  phase: "idle",
  collectionGuid: null,
  message: null,
  cardsScanned: 0,
  stopping: false,
  activity: null,
  current: null,
  lastCard: null,
  startedAt: null,
  pausedMs: 0,
  pausedAt: null,
  autoFeed: true,
};
export const PHONE_CAMERA_DEVICE_STORAGE_KEY = "mault:phone-camera-device-id";

export const JAM_TOAST_ID_PREFIX = "jam-module-";
export const JAM_VERIFY_SAMPLES = 3;
export const JAM_VERIFY_INTERVAL_MS = 750;
export const SCAN_POSITION_MODULE = 1;
export const MONITOR_OPEN_CARD_PARAM = "card";
export const MONITOR_REVIEW_PARAM = "review";
export const MONITOR_REVIEW_ONE_BY_ONE_PARAM_VALUE = "1";

export function unmatchedCardsPath(collectionGuid: string): string {
  return `${collectionViewPath(collectionGuid)}?${new URLSearchParams({ [UNMATCHED_VIEW_PARAM]: "1", [UNMATCHED_CARD_PARAM]: "1" })}`;
}

export function collectionCardPath(
  collectionGuid: string,
  scanId: string,
): string {
  return `${collectionViewPath(collectionGuid)}?${new URLSearchParams({ [MONITOR_OPEN_CARD_PARAM]: scanId })}`;
}

export function collectionReviewPath(collectionGuid: string, isMobile: boolean): string {
  return isMobile
    ? `${collectionViewPath(collectionGuid)}?${new URLSearchParams({ [MONITOR_REVIEW_PARAM]: MONITOR_REVIEW_ONE_BY_ONE_PARAM_VALUE })}`
    : `${collectionViewPath(collectionGuid)}?${CARD_REVIEW_SEARCH_PARAM}=1`;
}
export const CARD_SETS_STALE_MS = 15 * 60 * 1000;
export const CARD_SET_PICKER_LIMIT = 100;
export const MONITOR_NEEDS_REVIEW_CARDS_QUERY: CollectionCardsQuery = {
  ...ALL_CARDS_QUERY,
  filters: { ...EMPTY_CARD_FILTERS, needsAttention: true },
  unreviewed: true,
};
export const SENSOR_BLOCKED_TOAST_ID = "test-sensor-blocked";
export const EMERGENCY_STOPPED_TOAST_ID = "test-emergency-stopped";
export const SESSION_LOCK_ALERT_ID = "session-lock";

export const PARKED_PANELS_ROOT_CLASS =
  "fixed top-0 left-0 -z-10 invisible pointer-events-none";

export const UNMATCHED_RATE_TOAST_ID = "unmatched-rate";
export const RETAINED_SCAN_SETTINGS_TOAST_ID = "retained-scan-settings";

export const SHOW_SCAN_LOGS = runtimeEnv("VITE_SHOW_SCAN_LOGS") === "true";

export const ONNX_RUNTIME_FAILURE_TOAST_ID = "onnx-runtime-failure";

export const SCAN_IMAGE_URL_STALE_MS = 50 * 60 * 1000;

export const AUTO_CONNECT_PLUG_DELAY_MS = 1000;
export const AUTO_CONNECT_PAGE_LOAD_DELAY_MS = 2500;
export const AUTO_CONNECT_SETTLE_MS = 750;
export const AUTO_CONNECT_MAX_ATTEMPTS_PER_PORT = 3;
export const AUTO_CONNECT_ATTEMPT_WINDOW_MS = 60_000;
export const AUTO_CONNECT_TOAST_ID = "sorter-auto-connect";

export const SCAN_RATE_BUCKET_MS = 60_000;
export const SCAN_RATE_BUCKET_COUNT = 12;
export const SCAN_RATE_WINDOW_MS = SCAN_RATE_BUCKET_MS * SCAN_RATE_BUCKET_COUNT;
export const SCAN_RATE_REFRESH_MS = 5_000;


export const SCANNER_PATH = "/app";
export const SORTERS_OVERVIEW_PATH = "/app/sorters";

export const CORRECTION_AUTO_CLOSE_TICK_MS = 100;
export const CORRECTION_AUTO_CLOSE_DONE_DELAY_MS = 700;
export const CORRECTION_TIMER_RADIUS = 16;
export const CORRECTION_TIMER_CIRCUMFERENCE =
  2 * Math.PI * CORRECTION_TIMER_RADIUS;

export const SCANNER_LIVE_DETECTION_INTERVAL_MS = 300;
export const IDENTIFY_REQUEST_OPTIONS: ApiPostFormOptions = {
  timeoutMs: IDENTIFY_REQUEST_TIMEOUT_MS,
  reportsHttpStatus: true,
};
export const SCANNER_CAMERA_FRAME_RATE = 15;
export const SCANNER_BACKGROUND_PREVIEW_INTERVAL_MS = 1000;
export const SCANNER_PREVIEW_FRAME_TOLERANCE_MS = 8;
export const CPU_INFERENCE_MAX_CONNECTED_SORTERS = 1;
export const INFERENCE_WASM_MAX_THREADS = 4;
export const BROWSER_OCR_LANCZOS_LOBES = 3;
export const BROWSER_OCR_READ_TIMEOUT_MS = 5_000;
export const VISION_MODEL_DOWNLOAD_GROUPS: {
  group: VisionModelDownloadGroup;
  models: PinnedModel[];
}[] = [
  { group: "recognition", models: [CORNER_DETECTOR_MODEL, MILO_MODEL] },
  {
    group: "textReading",
    models: [PADDLE_OCR_DETECTION_MODEL, PADDLE_OCR_RECOGNITION_MODEL, PADDLE_OCR_DICTIONARY],
  },
];
export const LOCAL_VISION_RETRY_AFTER_FAILURE_MS = 30_000;
export const LOCAL_VISION_MAX_CONSECUTIVE_FAILURES = 3;
export const INFERENCE_WORKERS_PER_MODEL: Record<
  OnnxExecutionProviderPreference,
  number
> = {
  webgpu: MAX_CONNECTED_SORTERS,
  wasm: 1,
};
export const SORTER_LIMIT_MESSAGE_KEYS: Record<SorterLimitReason, string> = {
  plan: "stations.limitReached",
  hardCap: "stations.hardCapReached",
  cpuInference: "stations.cpuInferenceLimitReached",
};

export const HAND_SCAN_REARM_FINGERPRINT_DIFF = 0.08;
export const HAND_SCAN_FINGERPRINT_SIZE = 16;
export const HAND_SCAN_TRACKING_STATUSES: ScannerStatus[] = [
  "scanning",
  "paused",
  "settling",
  "no-match",
  "duplicate",
];

export const HAND_SCAN_CARD_TRACKING_STATUSES: ScannerStatus[] = [
  ...HAND_SCAN_TRACKING_STATUSES,
  "searching",
];

export const HAND_SCAN_TRACKING_IMAGE_SIZE = 256;

export const LIVE_DETECTION_STATUSES: ScannerStatus[] = [
  "scanning",
  "settling",
];

export const DOCUMENT_TITLE_BASE = "Mault";

export const BIN_CORRECTION_CONFIRM_KEYS = ["Enter", " "];

export const PHONE_CAMERA_PATH_PATTERN = /^\/app\/monitor\/[^/]+\/camera\/?$/;
export const QR_SCAN_INTERVAL_MS = 250;
export const QR_SCAN_MAX_DIMENSION = 640;
export const SCANNER_CONTROL_QR_MAX_DIMENSION = 1024;

export const PENDING_SCAN_SAVES_DB_NAME = "magic-vault-pending-scan-saves";
export const PENDING_SCAN_SAVES_STORE_NAME = "saves";
export const PENDING_SCAN_SAVES_DB_VERSION = 1;
export const SCAN_PILE_DB_NAME = "magic-vault-scan-pile";
export const SCAN_PILE_STORE_NAME = "piles";
export const SCAN_PILE_DB_VERSION = 1;
export const SCAN_PILE_FILING_CHOICES_STORAGE_KEY = "mault.scan-pile-filing-choices";
export const NO_STORAGE_LOCATION_OPTION_VALUE = "none";
export const NOT_FOIL_OPTION_VALUE = "not-foil";
export const PENDING_SCAN_SAVES_TOAST_ID = "pending-scan-saves";

export const SCAN_REGION_MASK_FILL = "rgb(0 0 0 / 0.4)";
export const SCAN_REGION_MASK_STROKE = "rgb(255 255 255 / 0.9)";

export const MOBILE_SCAN_CHIP_CLASS =
  "pointer-events-auto inline-flex h-11 min-w-11 items-center gap-1.5 rounded-lg bg-black/55 px-3 text-sm font-medium text-white backdrop-blur-md active:bg-black/70";
export const MOBILE_SCAN_SESSION_CHIP_CLASS =
  "pointer-events-auto border-transparent bg-black/55 text-white shadow-none backdrop-blur-md dark:bg-black/55 dark:hover:bg-black/70 max-md:px-2.5 max-md:text-xs max-md:data-[size=default]:h-9 [&_svg]:text-white";
export const MOBILE_SCAN_TEXT_ROW_CLASS =
  "pointer-events-auto flex min-w-0 max-w-full items-center gap-1.5 text-left text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.75)] active:opacity-70 disabled:active:opacity-100 [&_svg]:shrink-0 [&_svg]:drop-shadow";
export const MOBILE_SCAN_TOP_SCRIM_CLASS =
  "bg-linear-to-b from-black/60 via-black/60 via-65% to-transparent";
export const MOBILE_SCAN_RESULT_CHIP_CLASS =
  "pointer-events-auto flex min-h-11 items-center gap-2 rounded-lg bg-black/55 px-3 py-1.5 text-white backdrop-blur-md active:bg-black/70";
export const MOBILE_SCAN_BUY_CHIP_CLASS =
  "pointer-events-auto flex min-h-11 items-stretch rounded-lg bg-black/55 text-white backdrop-blur-md";
export const MOBILE_SCAN_PANEL_CLASS =
  "pointer-events-auto rounded-xl bg-black/60 p-3 text-white backdrop-blur-md";
export const MOBILE_SCAN_PANEL_ROW_CLASS = "flex touch-pan-y items-center gap-3 select-none";
export const SWIPE_TO_DISMISS_ACTIVATION_PX = 16;
export const SWIPE_TO_DISMISS_DISTANCE_PX = 96;

export const PI_CAMERA_PREVIEW_INTERVAL_MS = 250;
export const PI_CAMERA_PREVIEW_TIMEOUT_MS = 2000;
export const PI_SCAN_POLL_TIMEOUT_MS = 5000;
export const PI_CAMERA_HEALTH_RETRY_MS = 2000;

export const PI_SCAN_SESSION_API = `/api${PI_SCAN_SESSION_PATH}`;
export const DESKTOP_PIP_OPEN_DELAY_MS = 400;
export const DESKTOP_PIP_DRAG_THRESHOLD_PX = 4;
export const DESKTOP_PIP_CONTROL_ICONS: Record<DesktopScannerIcon, Icon> = {
  play: IconPlayerPlay,
  pause: IconPlayerPause,
  "auto-feed-on": IconBolt,
  "auto-feed-off": IconBolt,
  "clear-device": IconArrowBarToDown,
};

export const SCAN_IMAGE_IMPORT_ACCEPT = "image/jpeg,image/png,image/webp";
export const SCAN_IMAGE_IMPORT_MAX_DIMENSION_PX = 1600;
export const SCAN_IMAGE_IMPORT_PADDING_RATIO = 0.08;
export const SCAN_IMAGE_IMPORT_PADDING_COLOR = "#808080";
export const SCAN_PAGE_CARD_REGION_MARGIN_RATIO = 0.2;
export const SCAN_PAGE_CARD_EDGE_SAMPLES = 40;
export const SCAN_PAGE_CARD_EDGE_SAMPLE_START_RATIO = 0.12;
export const SCAN_PAGE_CARD_EDGE_SEARCH_RATIO = 0.06;
export const SCAN_PAGE_CARD_EDGE_MIN_SEARCH_PX = 8;
export const SCAN_PAGE_CARD_EDGE_MIN_GRADIENT = 6;
export const SCAN_PAGE_CARD_EDGE_MIN_BACKGROUND_DIFFERENCE = 12;
export const SCAN_PAGE_CARD_EDGE_OUTLIER_PX = 2;
export const SCAN_PAGE_CARD_EDGE_MIN_POINTS_RATIO = 0.5;
export const SCAN_PAGE_OTHER_SIDE_MIN_SUPPORTED_EDGES = 3;
export const SCAN_PAGE_OTHER_SIDE_SEARCH_MARGIN_RATIO = 0.5;
export const SCAN_PAGE_CARD_EDGE_MAX_TURN_RADIANS = 0.1;
export const SCAN_PAGE_CARD_EDGES: ReadonlyArray<readonly [ContourCornerName, ContourCornerName]> = [
  ["topLeft", "topRight"],
  ["topRight", "bottomRight"],
  ["bottomRight", "bottomLeft"],
  ["bottomLeft", "topLeft"],
];
export const SCANNER_HELPER_DPI = 300;
export const SCAN_PAGE_CARD_CROP_MARGIN_MM = 2;
export const SCAN_PAGE_CARD_MAX_LONG_SIDE_MM = 110;
export const SCAN_PAGE_BACKGROUND_SAMPLE_PX = 256;
export const MM_PER_INCH = 25.4;
export const SCAN_IMAGE_IMPORT_MATCHES_NEEDED = 1;
export const SCAN_IMAGE_IMPORT_CHECK_BOTH_ORIENTATIONS = true;
export const DOCUMENT_SCANNERS_QUERY_KEY = ["desktop", "document-scanners"] as const;
export const DOCUMENT_SCAN_FOLDER_QUERY_KEY = ["desktop", "document-scan-folder"] as const;
export const DOCUMENT_SCAN_ARCHIVE_FOLDER_QUERY_KEY = [
  "desktop",
  "document-scan-archive-folder",
] as const;
export const DOCUMENT_SCAN_ARCHIVE_FAILED_TOAST_ID = "document-scan-archive-failed";
export const DOCUMENT_SCANNER_CAMERA_ID_PREFIX = "document-scanner:";
export const DOCUMENT_SCANNER_CARD_ARRIVAL_TIMEOUT_MS = 4000;
export const DOCUMENT_SCANNER_FLATBED_CARD_ARRIVAL_TIMEOUT_MS = 30000;
export const DOCUMENT_SCANNER_CARD_ARRIVAL_POLL_MS = 150;
export const DOCUMENT_SCANNER_FEEDER_CARD_ARRIVAL_POLL_MS = 40;
export const DOCUMENT_SCANNER_IGNORED_IR_DROP_WAIT_MS = 1500;
export const DOCUMENT_SCANNER_MODES = ["feeder", "flatbed"] as const;
export const DOCUMENT_SCANNER_SPEEDUPS_FLAG: FeatureFlagKey = "documentScannerSpeedups";
export const DOCUMENT_SCANNER_CONTINUOUS_FEED_FLAG: FeatureFlagKey = "documentScannerContinuousFeed";
export const DOCUMENT_SCANNER_EARLY_FEED_FLAG: FeatureFlagKey = "documentScannerEarlyFeed";
export const FEEDER_SETUP_PROMPT_FLAG: FeatureFlagKey = "feederSetupPrompt";
export const DOCUMENT_SCANNER_FAST_DPI = 200;
export const FEEDER_SCAN_LANE_MARGIN_MM = 8;
export const FEEDER_SCAN_LANE_EDGE_MARGIN_MM = 1.5;
export const FEEDER_SCAN_LANE_STEP_MM = 5;
export const FEEDER_SCAN_LANE_LEARNING_CARD_COUNT = 3;
export const FEEDER_SCAN_LANE_INITIAL_STATE: FeederScanLaneState = {
  observedCardCount: 0,
  halfWidthMm: 0,
  widthMm: null,
  hasFailed: false,
};
export const FLATBED_DEFAULT_PLACEMENT: FlatbedPlacement = {
  leftMm: 0,
  topMm: 0,
  widthMm: 70,
  heightMm: 95,
};
export const FLATBED_EMPTY_PLACEMENT: FlatbedPlacement = {
  leftMm: 0,
  topMm: 0,
  widthMm: 0,
  heightMm: 0,
};
export const FLATBED_PLACEMENT_FIELD_NAMES = [
  "leftMm",
  "topMm",
  "widthMm",
  "heightMm",
] as const satisfies readonly (keyof FlatbedPlacement)[];
export const FLATBED_PLACEMENT_FIELD_STEP_MM = 0.1;
export const FLATBED_SCAN_MARGIN_MM = 4;
export const FLATBED_DEFAULT_GLASS_WIDTH_MM = 216;
export const FLATBED_MIN_PLACEMENT_MM = 40;
export const FLATBED_DETECTION_MAX_DIMENSION_PX = 600;
export const FLATBED_DETECTION_DARK_LUMINANCE = 200;
export const FLATBED_DETECTION_MIN_DARK_PIXELS_PER_LINE = 3;
export const FLATBED_DETECTION_PADDING_MM = 2;
export const FLATBED_CROPPED_PAGE_QUALITY = 0.92;
export const FLATBED_COUNTDOWN_TICK_MS = 250;
export const FLATBED_IDLE_STEPS: readonly FlatbedScanStep[] = [
  "place-card",
  "done",
];
export const FEEDER_CARD_SHEET_SIDES = ["front", "back"] as const;
export const FEEDER_CARD_FEED_EDGES = ["short", "long"] as const;
export const FEEDER_CARD_TOPS = ["upright", "upside-down"] as const;
export const FEEDER_CARD_DEFAULT_SETUP: FeederCardSetup = {
  sheetSide: "front",
  feedEdge: "short",
  cardTop: "upright",
};
export const FEEDER_CARD_ROTATED_PAGE_QUALITY = 0.92;
export const FEEDER_CARD_SETUP_FORM_ID = "feeder-card-setup-form";
export const SCAN_PAGE_SAVED_IMAGE_MAX_DIMENSION_PX = 1200;
export const SCAN_PAGE_SAVED_IMAGE_QUALITY = 0.85;
export const SCAN_PAGE_ORIENTATION_SAMPLE_WIDTH_PX = 24;
export const SCAN_PAGE_ORIENTATION_SAMPLE_HEIGHT_PX = 34;
export const STANDALONE_DOCUMENT_PREFETCH_STATUSES: readonly ScannerStatus[] = [
  "settling",
  "searching",
  "captured",
];
export const STANDALONE_DOCUMENT_FEED_STATUSES: readonly ScannerStatus[] = [
  "scanning",
  "no-match",
];

export const STATION_STATUS_BADGE_VARIANTS: Record<
  StationStatus,
  "success" | "warning" | "destructive" | "outline" | "secondary"
> = {
  sorting: "success",
  paused: "warning",
  ready: "secondary",
  attention: "destructive",
  offline: "outline",
};

export const STATION_ATTENTION_FIXES: Record<
  StationAttentionKind,
  StationAttentionFix
> = {
  jam: "resume",
  hopperEmpty: "resume",
  feederError: "resume",
  noCardDetected: "resume",
  cardStuckInModuleOne: "resume",
  sorterNotResponding: "resume",
  routingFailed: "resume",
  saveFailed: "resume",
  binLimit: "emptyBin",
  binsFull: "emptyBin",
  packsComplete: "emptyBin",
  orderSortNotOnList: "resume",
  orderSortExtraCopy: "resume",
  scanLimit: "openSorter",
  sorterLimit: "openSorter",
  collectionLocked: "openSorter",
  scannerError: "openSorter",
  emergencyStopped: "openSorter",
};

export const SORTER_TILE_PRIORITY = {
  attention: 0,
  sorting: 1,
  paused: 2,
  ready: 3,
  offline: 4,
} as const satisfies Record<StationStatus, number>;

export const STATION_TILE_ATTENTION_CLASS =
  "border-destructive ring-1 ring-destructive";

export const SORTERS_GRID_CLASS =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export const CATCH_ALL_WARNING_HIDDEN_STATUSES: ScannerStatus[] = [
  "initializing",
  "requesting-camera",
  "error",
  "settling",
  "searching",
  "paused",
  "duplicate",
  "no-match",
];

export const FLATBED_OVERRIDDEN_STATUSES: ScannerStatus[] = [
  "error",
  "duplicate",
  "no-match",
];

export const SCAN_STATS_SKELETON_TILE_KEYS = ["first", "second", "third", "fourth"];
export const SCAN_STATS_SUMMARY_SEPARATOR = " · ";

export const PI_SORTER_RECONNECT_INTERVAL_MS = 5000;

export const FOIL_NONE_VALUE = "none";

export const SET_SEARCH_MENU_NAVIGATION_KEYS: ReadonlySet<string> = new Set([
  "ArrowDown",
  "ArrowUp",
  "Escape",
  "Tab",
]);

export const PAUSED_TAB_HIDDEN_TOAST_ID = "scanner-paused-tab-hidden";
export const PAUSED_AFTER_UNMATCHED_SCANS_TOAST_ID = "scanner-paused-after-unmatched-scans";
export const MONITOR_CARD_GRID_CLASS =
  "grid gap-2 p-4 md:gap-1.5 md:px-3 md:py-2 grid-cols-3 @md:grid-cols-4 @4xl:grid-cols-6 @5xl:grid-cols-8";

export const NO_SESSION_STORAGE_BATCH_STARTS: SessionStorageBatchStart[] = [];
export const SERVER_VERSION_QUERY_KEY = ["server-version"] as const;

export const MOBILE_CARD_LIST_LOAD_AHEAD_MARGIN = "0px 0px 600px 0px";
export const MOBILE_MONITOR_TOOLBAR_HEIGHT = "4rem";

export const SESSION_SCANS_LIMIT = 500;
export const SESSION_SCANS_IMAGE_LIMIT = 30;
export const MOBILE_SCAN_NOTICE_VISIBLE_LIMIT = 2;
export const MOBILE_SCAN_ACTION_CLASS =
  "pointer-events-auto inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg bg-white/15 px-3 text-sm font-semibold text-white active:bg-white/25 disabled:opacity-50";
export const MOBILE_SCAN_CHROME_RUNNING_STATUSES: ScannerStatus[] = [
  "scanning",
  "settling",
  "searching",
  "captured",
];
export const SCAN_MARK_FINISH_BUTTONS_MAX = 3;

export const SCAN_MARK_GRADE_HOTKEYS = [
  "scanMarkNM",
  "scanMarkLP",
  "scanMarkMP",
  "scanMarkHP",
  "scanMarkDMG",
  "scanMarkGrade6",
  "scanMarkGrade7",
] as const satisfies readonly HotkeyId[];

export const CARDMARKET_ONLY_SCAN_MARK_HOTKEYS: readonly HotkeyId[] = ["scanMarkGrade6", "scanMarkGrade7"];

export const SCAN_SAVE_STATE_ICONS = {
  saving: IconUpload,
  saved: IconCircleCheck,
  queued: IconCloudOff,
  failed: IconCircleX,
  notSaved: IconInfoCircle,
  removed: IconTrash,
  inPile: IconCards,
} as const satisfies Record<ScanSaveState, Icon>;

export const FOIL_LIGHTING_LOG_PIXEL_STRIDE = 7;

export const CAMERA_PILL_NAME_MAX_LENGTH = 10;
export const CAMERA_NAME_USB_ID_SUFFIX = /\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i;

export const CAMERA_OVERLAY_BUTTON_CLASS =
  "grid size-11 place-items-center rounded-full bg-black/60 text-white active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:size-8";

export const OTHER_SIDES_DEBUG_SEARCH_QUERY = "Treasure";

export const OTHER_SIDES_DEBUG_SEARCH_MAX_PAGES = 5;

export const OTHER_SIDES_DEBUG_MATCH_DISTANCE = 0.03;

export const SCANNER_STATUS_PILL_CLASS =
  "rounded-full bg-background/85 backdrop-blur-sm hover:bg-background aria-expanded:bg-background dark:bg-background/85 dark:hover:bg-background dark:aria-expanded:bg-background";
