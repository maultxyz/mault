import type {
  CameraCalibrationAid,
  DeviceToggleKey,
  ModuleDelayField,
  ServoConfig,
  SetupIntroPart,
  SetupIrSeen,
  SetupServoPosition,
  CalibrationSection,
  FoilCalibrationWizardStep,
  FoilLightingCalibrationFinish,
  FoilLightingCalibrationStatus,
} from "@/lib/interfaces/calibration";
import {
  IconAdjustmentsHorizontal,
  IconAlertTriangle,
  IconArrowBarToDown,
  IconArrowsHorizontal,
  IconChecklist,
  IconCircleCheck,
  IconColumns2,
  IconFocus2,
  IconInfoCircle,
  IconLayoutBoardSplit,
  IconPlugConnected,
  IconRotateClockwise,
  IconStack2,
  IconTargetArrow,
  type Icon,
} from "@tabler/icons-react";
import {
  type FoilLightingCalibrationCard,
  type FirmwareFeature,
  SERVO_PULSE_MAX,
  SERVO_PULSE_MIN,
  type SystemBenchmarkFindingTone,
  type SystemBenchmarkRating,
} from "@magic-vault/shared";

export const FEEDER_STOP_PULSE_SLIDER_RANGE = 50;

export const FEEDER_STOP_GUIDE_STEPS = [
  "zero",
  "stops",
  "starts",
  "middle",
] as const;

export const FEEDER_DURATION_SLIDER_MAX = 10_000;
export const FEEDER_PULSE_DURATION_SLIDER_MAX = 500;
export const FEEDER_PAUSE_DURATION_SLIDER_MAX = 1_000;
export const FEEDER_SETTLE_DURATION_SLIDER_MAX = 2_000;
export const FEEDER_REVERSE_DURATION_SLIDER_MAX = 1_000;
export const PADDLE_CLOSE_DELAY_SLIDER_MAX = 1_000;
export const PADDLE_OPEN_DELAY_SLIDER_MAX = 1_000;
export const PUSHER_HOLD_DURATION_SLIDER_MAX = 1_000;

export const MODULE_DELAY_FIELDS: ModuleDelayField[] = [
  "paddleOpenDelay",
  "pusherHoldDuration",
  "paddleCloseDelay",
];

export const PUSH_TEST_DIRECTIONS = ["left", "right"] as const;

export const BIN_SLOTS_PHYSICAL_ORDER = [
  { direction: "right", labelKey: "binConfigurations.moduleLeft" },
  { direction: "left", labelKey: "binConfigurations.moduleRight" },
] as const;

export const MODULE_DELAY_SLIDER_MAX: Record<ModuleDelayField, number> = {
  pusherHoldDuration: PUSHER_HOLD_DURATION_SLIDER_MAX,
  paddleCloseDelay: PADDLE_CLOSE_DELAY_SLIDER_MAX,
  paddleOpenDelay: PADDLE_OPEN_DELAY_SLIDER_MAX,
};

export const MODULE_DELAY_FIRMWARE_FEATURES: Partial<
  Record<ModuleDelayField, FirmwareFeature>
> = {
  paddleOpenDelay: "paddleOpenDelay",
};
export const CAPTURE_SETTLE_DELAY_SLIDER_MAX = 2_000;
export const MATCHES_NEEDED_MIN = 1;
export const MATCHES_NEEDED_SLIDER_MAX = 5;

export function sliderMax(value: number, defaultMax: number): number {
  return Math.max(defaultMax, value);
}

export const PUSHER_NEUTRAL_OFFSET_WARNING_THRESHOLD_PERCENT = 16;

export const PUSHER_NEUTRAL_OFFSET_WARNING_THRESHOLD = Math.round(
  (PUSHER_NEUTRAL_OFFSET_WARNING_THRESHOLD_PERCENT / 100) *
    (SERVO_PULSE_MAX - SERVO_PULSE_MIN),
);

export const PUSHER_SUGGESTED_OFFSET_PERCENT = { min: 10, max: 12 };

export const SERVOS: ServoConfig[] = [
  {
    name: "bottom",
    labelKey: "servos.bottom.label",
    positions: ["closed", "open"],
  },
  {
    name: "paddle",
    labelKey: "servos.paddle.label",
    positions: ["closed", "open"],
  },
  {
    name: "pusher",
    labelKey: "servos.pusher.label",
    positions: ["left", "neutral", "right"],
  },
];

export const SETUP_SERVO_POSITIONS: SetupServoPosition[] = [
  { servo: "bottom", position: "closed", calKey: "bottomClosed", restKey: "bottomClosed" },
  { servo: "bottom", position: "open", calKey: "bottomOpen", restKey: "bottomClosed" },
  { servo: "paddle", position: "closed", calKey: "paddleClosed", restKey: "paddleClosed" },
  { servo: "paddle", position: "open", calKey: "paddleOpen", restKey: "paddleClosed" },
  { servo: "pusher", position: "neutral", calKey: "pusherNeutral", restKey: "pusherNeutral" },
  { servo: "pusher", position: "left", calKey: "pusherLeft", restKey: "pusherNeutral" },
  { servo: "pusher", position: "right", calKey: "pusherRight", restKey: "pusherNeutral" },
];

export function emptySetupIrSeen(): SetupIrSeen {
  return { modules: new Set(), hopper: false };
}

export const SETUP_INTRO_PARTS: { key: SetupIntroPart; icon: Icon }[] = [
  { key: "feeder", icon: IconRotateClockwise },
  { key: "module", icon: IconStack2 },
  { key: "bottom", icon: IconArrowBarToDown },
  { key: "paddle", icon: IconColumns2 },
  { key: "pusher", icon: IconArrowsHorizontal },
];

export const DEVICE_TOGGLE_KEYS: DeviceToggleKey[] = [
  "autoConnect",
  "testOnConnect",
  "pipelinedFeed",
  "overlappingRoutes",
];

export const CALIBRATION_SECTION_PATHS: Record<CalibrationSection, string> = {
  connection: "connection",
  layout: "layout",
  calibration: "calibration",
  scanRegion: "scan-region",
  test: "test",
};

export const CALIBRATION_PATH_SECTIONS: Record<string, CalibrationSection> = {
  connection: "connection",
  layout: "layout",
  calibration: "calibration",
  "scan-region": "scanRegion",
  test: "test",
};

export const DEFAULT_CALIBRATION_SECTION: CalibrationSection = "connection";

export const CALIBRATION_SECTIONS = [
  { section: "connection", icon: IconPlugConnected },
  { section: "layout", icon: IconLayoutBoardSplit },
  { section: "calibration", icon: IconAdjustmentsHorizontal },
  { section: "scanRegion", icon: IconFocus2 },
  { section: "test", icon: IconChecklist },
] as const satisfies readonly {
  section: CalibrationSection;
  icon: Icon;
}[];

export const CALIBRATION_LIVE_DETECTION_INTERVAL_MS = 200;

export const CALIBRATE_PATH = "/app/calibrate";
export const CALIBRATE_MODULE_PARAM = "module";
export const SORTER_CONNECTION_SETUP_PATH = `${CALIBRATE_PATH}/connection`;
export const CAMERA_SETTINGS_PATH = `${CALIBRATE_PATH}/scan-region`;
export const calibrateModulePath = (module: number) =>
  `${CALIBRATE_PATH}/calibration?${CALIBRATE_MODULE_PARAM}=${module}`;
export const calibrateModuleElementId = (module: number) =>
  `calibrate-module-${module}`;

export const FOIL_LIGHTING_CALIBRATION_LOG_COLLAPSED_COUNT = 12;

export const CAMERA_CALIBRATION_AID_PARAM = "aid";
export const CAMERA_CALIBRATION_AID_PARAM_VALUES: Record<CameraCalibrationAid, string> = {
  printingCheck: "scan-check",
  foilCalibration: "foil-calibration",
};
export const calibrationAidOpenerElementId = (aid: CameraCalibrationAid) =>
  `camera-calibration-aid-${aid}`;
export const CALIBRATION_AID_HEADING_ID = "camera-calibration-aid-heading";
export const CALIBRATION_AID_ICONS: Record<CameraCalibrationAid, Icon> = {
  printingCheck: IconFocus2,
  foilCalibration: IconTargetArrow,
};

export const PRINTING_SCORE_FORM_ID = "camera-printing-score-form";
export const PRINTING_SCORE_RESULTS_HEADING_ID = "camera-printing-score-results-heading";

export const PRINTING_MATCH_SCORE_ANCHORS: readonly {
  distanceShareOfThreshold: number;
  score: number;
}[] = [
  { distanceShareOfThreshold: 0, score: 100 },
  { distanceShareOfThreshold: 0.25, score: 100 },
  { distanceShareOfThreshold: 0.575, score: 75 },
  { distanceShareOfThreshold: 0.75, score: 50 },
  { distanceShareOfThreshold: 1, score: 0 },
];

export const SYSTEM_BENCHMARK_DETECTOR_FRAME_WIDTH = 1280;
export const SYSTEM_BENCHMARK_DETECTOR_FRAME_HEIGHT = 720;
export const SYSTEM_BENCHMARK_RESULTS_HEADING_ID = "system-benchmark-results-heading";

export const SYSTEM_BENCHMARK_FINDING_ICONS: Record<SystemBenchmarkFindingTone, Icon> = {
  success: IconCircleCheck,
  info: IconInfoCircle,
  warning: IconAlertTriangle,
};

export const SYSTEM_BENCHMARK_RATING_BADGE_VARIANTS: Record<
  SystemBenchmarkRating,
  "success" | "secondary" | "warning"
> = {
  fast: "success",
  typical: "secondary",
  slow: "warning",
};

export const SORTER_LED_PREVIEW_DEBOUNCE_MS = 150;

export const FOIL_LIGHTING_FAILED_STATUSES: readonly FoilLightingCalibrationStatus[] = [
  "ledFailed",
  "cameraFailed",
  "saveFailed",
  "dropFailed",
  "cardStuck",
  "feedFailed",
];

export const FOIL_LIGHTING_COMMAND_TIMEOUT_MS = 3_000;
export const FOIL_LIGHTING_COMMAND_ATTEMPTS = 4;
export const FOIL_LIGHTING_IDLE_WAIT_MAX_MS = 8_000;
export const FOIL_LIGHTING_IDLE_RETRY_MS = 50;

export const FOIL_LIGHTING_CALIBRATION_FINISHES: readonly FoilLightingCalibrationFinish[] =
  ["foil", "nonFoil"];
export const FOIL_CALIBRATION_WIZARD_STEPS: readonly FoilCalibrationWizardStep[] = [
  "prepare",
  "foil",
  "nonFoil",
  "review",
];
export const FOIL_CALIBRATION_WIZARD_SUGGESTED_CARDS_PER_FINISH = 15;
export const FOIL_LIGHTING_CALIBRATION_EXPOSURE_SETTLE_MS = 1000;
export const FOIL_LIGHTING_CALIBRATION_THUMBNAIL_WIDTH = 160;
export const FOIL_LIGHTING_CALIBRATION_THUMBNAIL_QUALITY = 0.8;
export const FOIL_LIGHTING_STRICTNESS_STEP_SIZE = 0.05;
export const FOIL_LIGHTING_STRICTNESS_STEP_COUNT = 125;
export const NO_FOIL_LIGHTING_CALIBRATION_CARDS: FoilLightingCalibrationCard[] = [];
