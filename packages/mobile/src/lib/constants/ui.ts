export const DECIMAL_INPUT_PATTERN = /^\d*\.?\d{0,2}$/;
export const SIGNED_DECIMAL_INPUT_PATTERN = /^-?\d*\.?\d{0,2}$/;
export const BUTTON_HEIGHTS = { sm: 32, md: 40, lg: 48 } as const;
export const BUTTON_PADDING_HORIZONTAL = { sm: 14, md: 18, lg: 24 } as const;
export const IOS_BUTTON_CONTROL_SIZES = { sm: "small", md: "regular", lg: "regular" } as const;
export const IOS_BUTTON_LABEL_MIN_HEIGHTS = { sm: 20, md: 26, lg: 34 } as const;
export const IOS_BUTTON_LABEL_FONT_SIZES = { sm: 15, md: 16, lg: 17 } as const;
export const IOS_BUTTON_ICON_SIZE = 16;
export const IOS_BUTTON_STYLES = {
  primary: "borderedProminent",
  secondary: "bordered",
  destructive: "borderedProminent",
  ghost: "borderless",
  apple: "borderedProminent",
} as const;
export const IOS_ICON_BUTTON_STYLES = {
  neutral: "bordered",
  primary: "borderedProminent",
  plain: "borderless",
  camera: "glass",
} as const;
export const MIN_TOUCH_TARGET = 44;
export const CAMERA_TEXT_ROW_PRESSABLE_HEIGHT = 36;
export const CAMERA_TEXT_ROW_HIT_SLOP = (MIN_TOUCH_TARGET - CAMERA_TEXT_ROW_PRESSABLE_HEIGHT) / 2;
export const CHIP_MIN_HEIGHT = 34;
export const CHIP_TOUCH_TARGET_PADDING = (MIN_TOUCH_TARGET - CHIP_MIN_HEIGHT) / 2;
export const COMPACT_CONTROL_MIN_HEIGHT = 32;
export const COUNT_BADGE_MIN_SIZE = 16;
export const COUNT_BADGE_LINE_HEIGHT = 14;
export const TOP_BAR_HEIGHT = 44;
export const TOP_BAR_BRAND_ICON_SIZE = 34;
export const TOP_BAR_SWITCHER_HEIGHT = 32;
export const TOP_BAR_AVATAR_SIZE = 28;
export const TOP_BAR_PROGRESS_WIDTH = 20;
export const PRESSED_OPACITY = 0.7;
export const CARD_LIST_FIGURES_HIT_SLOP = { top: 10, bottom: 10, left: 8, right: 8 } as const;
export const QUICK_ACTION_ICON_SIZE = 48;
export const INPUT_HEIGHT = 44;
export const FIELD_OUTLINE_WIDTH = 1.5;
export const SEARCH_INPUT_CLEAR_BUTTON_HIT_SLOP = 12;
export const SEARCH_INPUT_HEIGHT = 40;
export const LIST_ROW_MIN_HEIGHT = 48;
export const LIST_ROW_ICON_SIZE = 36;
export const LIST_ROW_GLYPH_SIZE = 22;
export const LIST_ROW_GLYPH_SLOT_WIDTH = 28;
export const PAGE_HEADER_ICON_BUTTON_SIZE = 40;
export const IOS_HEADER_BAR_ICON_BUTTON_SIZE = 36;
export const SKELETON_PULSE_MS = 900;
export const DISABLED_OPACITY = 0.5;
export const SLIDER_THUMB_SIZE = 24;
export const SLIDER_TRACK_HEIGHT = 4;
export const SLIDER_HIT_HEIGHT = 40;
export const ICON_BADGE_SIZE = 36;

export const THEME_PREFERENCES = ["light", "dark", "system"] as const;

export const SHUTTER_SIZE = 64;
export const SHUTTER_ICON_SIZE = 26;
export const CAMERA_TOP_SCRIM_GRADIENT =
  "linear-gradient(to bottom, rgba(0, 0, 0, 0.6) 0%, rgba(0, 0, 0, 0.6) 65%, rgba(0, 0, 0, 0) 100%)";
export const CAMERA_TEXT_SHADOW = {
  textShadowColor: "rgba(0, 0, 0, 0.75)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 3,
} as const;
export const MULTILINE_INPUT_MIN_HEIGHT = 200;
export const LIST_SKELETON_TITLE_WIDTHS = ["55%", "45%", "35%"] as const;
export const LIST_SKELETON_SUBTITLE_WIDTHS = ["35%", "25%", "30%"] as const;
export const SECTION_SKELETON_HEADER_MIN_HEIGHT = 28;
export const SWITCH_ROW_SKELETON_SWITCH_SIZE = { width: 51, height: 31 } as const;
export const PILL_MIN_HEIGHT = 20;
export const SHEET_MAX_HEIGHT_RATIO = 0.85;
export const IOS_SHEET_TOP_PADDING = 24;

export const SHEET_HEADER_SIDE_MIN_WIDTH = 36;
export const ANDROID_SHEET_MAX_WIDTH = 640;
export const ANDROID_SHEET_TOP_PADDING = 0;
export const ANDROID_SHEET_DRAG_HANDLE_HEIGHT = 48;
export const SHEET_KEYBOARD_TOP_MARGIN = 16;
export const SHEET_DISMISS_FALLBACK_MS = 1000;

export const CALLOUT_ERROR_FADE_IN_MS = 200;
export const TRANSIENT_ENTER_MS = 200;
export const TRANSIENT_EXIT_MS = 140;
export const PROGRESS_BAR_CHANGE_MS = 240;
export const TOAST_DEFAULT_DURATION_MS = 4000;
export const TOAST_UNDO_DURATION_MS = 6000;
export const TOAST_SCREEN_READER_DURATION_MULTIPLIER = 3;
export const TOAST_BOTTOM_OFFSET = 72;
export const TOAST_FADE_MS = 160;
export const SCROLL_EVENT_THROTTLE_MS = 16;
export const TOAST_SWIPE_ACTIVATION_OFFSET = 12;
export const TOAST_SWIPE_DISMISS_DISTANCE = 80;
export const TOAST_SWIPE_DISMISS_VELOCITY = 800;
export const TOAST_DISMISS_ICON_SIZE = 18;
export const EMPTY_STATE_ICON_SIZE = 56;
export const PROGRESS_BAR_HEIGHT = 6;
export const CHECKBOX_INDICATOR_SIZE = 24;

export const FOIL_GRADIENT_STOPS = [
  { offset: "0", color: "#e879f9" },
  { offset: "0.5", color: "#22d3ee" },
  { offset: "1", color: "#fcd34d" },
] as const;

export const FOIL_TEXT_COLOR = "#0a0a0a";

export const FOIL_FRAME_WIDTH = 2;

export const FOIL_PILL_OVER_CARD_ART_SHADOW = "0px 1px 4px rgba(0, 0, 0, 0.45)";

export const STAT_TILE_DOT_SIZE = 8;
export const STAT_TILE_ICON_SIZE = 16;
