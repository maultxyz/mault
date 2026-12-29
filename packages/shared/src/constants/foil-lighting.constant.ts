import { LEDS_PER_STRIP } from "./firmware.constant";
import type {
  FoilFinishRegions,
  FoilLightingState,
} from "../interfaces/foil-lighting.interface";
import { POKEMON_FINISH_BASE_LABELS } from "./pokemon-variants.constant";

export const FOIL_LIGHTING_SINGLE_LED_KEYS = [
  "led1",
  "led2",
  "led3",
  "led4",
  "led5",
  "led6",
  "led7",
  "led8",
] as const;

export const FOIL_LIGHTING_KEYS = [
  ...FOIL_LIGHTING_SINGLE_LED_KEYS,
  "noLeds",
] as const;

export const FOIL_LIGHTING_STRIP_NUMBER = 1;
export const FOIL_LIGHTING_CARD_WIDTH = 756;
export const FOIL_LIGHTING_CARD_HEIGHT = 1056;
export const FOIL_LIGHTING_ANALYSIS_WIDTH = 252;
export const FOIL_LIGHTING_ANALYSIS_HEIGHT = 352;
export const FOIL_LIGHTING_EDGE_MARGIN_X = 0.06;
export const FOIL_LIGHTING_EDGE_MARGIN_Y = 0.05;
export const FOIL_COLOR_SHIFT_HALF_WEIGHT_LED_LIGHT = 0.03;
export const FOIL_LIGHTING_DETECTION_UNLIT_KEY: (typeof FOIL_LIGHTING_KEYS)[number] =
  "noLeds";
export const FOIL_LIGHTING_DETECTION_BRIGHTNESS = 255;
export const FOIL_LIGHTING_DETECTION_CAMERA_EXPOSURE = 156.25;
export const FOIL_LIGHTING_DETECTION_POLL_MS = 40;
export const FOIL_LIGHTING_DETECTION_MAX_SETTLE_MS = 720;
export const FOIL_LIGHTING_DETECTION_STEADY_SETTLE_MS = 320;
export const FOIL_LIGHTING_DETECTION_STEADY_MAX_JITTER = 1;
export const FOIL_COLOR_SHIFT_METHODS = [
  "standard",
  "evenTint",
  "darkFade",
  "evenTintDarkFade",
] as const;
export const FOIL_COLOR_SHIFT_DARK_FADE_EXPONENT = 2;
export const FOIL_LIGHTING_CALIBRATION_METHOD_PENALTY = 0.005;
export const FOIL_LIGHTING_CALIBRATION_EXPOSURE_CHANGE_PENALTY = 0.005;
export const FOIL_READING_SPREAD_MIN_REPEATS = 4;
export const FOIL_READING_SPREAD_MIN = 0.03;
export const FOIL_READING_SPREAD_MAX = 0.5;
export const FOIL_LIGHTING_DETECTION_SETTLED_JITTER_SHARE = 0.25;
export const FOIL_LIGHTING_AVERAGED_FRAMES_PER_LED = 4;
export const FOIL_LIGHTING_MAX_FRAMES_PER_LED = 16;
export const FOIL_LIGHTING_CAPTURES_PER_AVERAGED_FRAME = 3;
export const FOIL_COLOR_SHIFT_UNCERTAIN_RATIO = 1.2;
export const FOIL_LIGHTING_STILL_PICTURE_MIN_WAIT_MS = 250;
export const FOIL_LIGHTING_STILL_PICTURE_MAX_WAIT_MS = 1000;
export const FOIL_LIGHTING_STILL_PICTURE_POLL_MS = 40;
export const FOIL_LIGHTING_STILL_PICTURE_MAX_DIFFERENCE = 1;
export const FOIL_LIGHTING_STILL_PICTURE_FRAME_COUNT = 2;
export const FOIL_LIGHTING_FRAME_DIFFERENCE_STRIDE = 16;
export const FOIL_LIGHTING_FRAME_DIFFERENCE_BLOCK_SIZE = 8;
export const FOIL_LIGHTING_CALIBRATION_MIN_LIT_LEDS = 2;
export const FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH = 3;
export const FOIL_LIGHTING_CALIBRATION_NARROWING_CARDS_PER_FINISH = 5;
export const FOIL_LIGHTING_CALIBRATION_NARROWED_EXPOSURE_COUNT = 2;
export const FOIL_LIGHTING_CALIBRATION_LED_COUNT_PENALTY = 0.002;
export const FOIL_LIGHTING_CALIBRATION_MAX_CARDS_PER_SORTER = 1000;
export const FOIL_LIGHTING_SETTINGS_MAX_GAMES = 100;
export const FOIL_LIGHTING_GAME_KEY_MAX_LENGTH = 100;
export const FOIL_LIGHTING_CALIBRATION_MAX_EXPOSURES_PER_CARD = 8;
export const FOIL_LIGHTING_CALIBRATION_MAX_THUMBNAIL_LENGTH = 60_000;
export const FOIL_LIGHTING_CALIBRATION_THUMBNAIL_PREFIX = "data:image/jpeg;base64,";
export const FOIL_LIGHTING_CALIBRATION_CAMERA_EXPOSURES = [
  156.25, 312.5, 625, 1250,
] as const;
export const FOIL_LIGHTING_SETTINGS_MAX_CAMERA_EXPOSURE = 10000;
export const FOIL_COLOR_SHIFT_CLIPPING_FADE_EXPONENT = 8;
export const FOIL_COLOR_SHIFT_LED_PAIR_COUNT =
  (FOIL_LIGHTING_SINGLE_LED_KEYS.length * (FOIL_LIGHTING_SINGLE_LED_KEYS.length - 1)) / 2;
export const FOIL_COLOR_SHIFT_CALIBRATION_LOWEST = 0.001;
export const FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD = 0.002;
export const FOIL_COLOR_SHIFT_CALIBRATION_STEP = 0.05;
export const FOIL_COLOR_SHIFT_CALIBRATION_STEP_COUNT = 140;
export const FOIL_COLOR_SHIFT_CALIBRATION_READING_SPREAD = 0.2;
export const FOIL_COLOR_SHIFT_SETTINGS_MAX_THRESHOLD = 2;

export const FOIL_FINISH_REGION_MIN_RATIO = 1.5;
export const FOIL_FINISH_REGIONS_BY_GAME_KEY: Record<string, FoilFinishRegions> = {
  pokemon: {
    art: { left: 0.12, right: 0.88, top: 0.17, bottom: 0.44 },
    outsideArt: { left: 0.08, right: 0.92, top: 0.57, bottom: 0.88 },
    finishByRegion: {
      art: POKEMON_FINISH_BASE_LABELS.holo,
      outsideArt: POKEMON_FINISH_BASE_LABELS.reverse,
    },
  },
};
export const FOIL_COLOR_SHIFT_MAP_DEFAULT_FULL_SCALE = 0.12;
export const FOIL_COLOR_SHIFT_MAP_FULL_SCALE_THRESHOLDS = 4;
export const FOIL_COLOR_SHIFT_MAP_HALF_VISIBLE_WEIGHT = 0.005;
export const FOIL_COLOR_SHIFT_MAP_JPEG_QUALITY = 0.75;
export const FOIL_COLOR_SHIFT_MAP_COLORS: readonly (readonly [number, number, number])[] = [
  [0, 0, 4],
  [66, 10, 104],
  [147, 38, 103],
  [221, 81, 58],
  [252, 165, 10],
  [252, 255, 164],
];

const ledsLitWhere = (isLit: (ledIndex: number) => boolean): boolean[] =>
  Array.from({ length: LEDS_PER_STRIP }, (_, ledIndex) => isLit(ledIndex));

export const FOIL_LIGHTING_STATES: readonly FoilLightingState[] = [
  ...FOIL_LIGHTING_SINGLE_LED_KEYS.map((key, litLedIndex) => ({
    key,
    isLedLit: ledsLitWhere((ledIndex) => ledIndex === litLedIndex),
  })),
  { key: "noLeds", isLedLit: ledsLitWhere(() => false) },
];
