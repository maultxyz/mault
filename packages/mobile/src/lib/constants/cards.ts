import { SPACING } from "@/lib/constants/theme";

export const CANDIDATE_THUMB_WIDTH = 168;
export const CANDIDATE_THUMB_SMALL_WIDTH = 104;
export const LARGE_CANDIDATE_CARDS_KEY = "mault:large-candidate-cards";
export const CANDIDATE_SECTION_PADDING = SPACING.md;
export const PRICE_TABLE_COLUMN_WIDTH = 84;
export const AUTO_CHECK_GLOW_CYCLE_MS = 7_000;
export const AUTO_CHECK_GLOW_FADE_MS = 700;
export const AUTO_CHECK_GLOW_DISPLAY_CORNER_RADIUS = 48;
export const AUTO_CHECK_GLOW_STROKES = [
  { depth: 2, opacity: 0.6 },
  { depth: 4, opacity: 0.22 },
  { depth: 7, opacity: 0.14 },
  { depth: 10, opacity: 0.1 },
  { depth: 14, opacity: 0.08 },
  { depth: 18, opacity: 0.06 },
  { depth: 23, opacity: 0.05 },
  { depth: 28, opacity: 0.04 },
] as const;
export const AUTO_CHECK_GLOW_LAYERS = [
  { key: "first", x1: "0", y1: "0", x2: "1", y2: "1", colors: ["#5b7cfa", "#a45cf6", "#f0559e", "#ff8a4c"] },
  { key: "second", x1: "1", y1: "0", x2: "0", y2: "1", colors: ["#ff8a4c", "#f0559e", "#a45cf6", "#38b6ff"] },
  { key: "third", x1: "1", y1: "1", x2: "0", y2: "0", colors: ["#38b6ff", "#5b7cfa", "#f0559e", "#a45cf6"] },
] as const;
export const REVIEW_GRID_WIDE_MIN_WIDTH = 600;
export const REVIEW_GRID_SKELETON_SINGLE_COLUMN_TILE_COUNT = 2;
export const CARD_DETAIL_SHARE_ACTION = "share";
export const CARD_DETAIL_REMOVE_ACTION = "remove";
export const CARD_DETAIL_MENU_SHEETS = ["foil", "stamp", "condition", "language", "location", "collection"] as const;
export const UNMATCHED_PHOTO_WIDTH_FRACTION = 0.55;
export const SCAN_ATTRIBUTE_FIELD_WIDTH = "47%";

export const CARD_DETAIL_SKELETON_DETAIL_ROWS = 4;
export const CARD_DETAIL_SKELETON_CHIP_WIDTHS = [132, 88, 84, 72] as const;
export const CARD_ATTRIBUTE_CHIP_MIN_HEIGHT = 36;
export const CARD_ATTRIBUTE_CHIP_ICON_SIZE = 14;
export const CARD_DETAIL_HEADER_THUMB_WIDTH = 104;
export const CARD_DETAIL_STATUS_ICON_SIZE = 14;
export const CARD_DETAIL_SKELETON_PRICE_ROWS = 2;
export const CARD_DETAIL_HEADER_ACTION_COUNT = 3;
export const CARD_REVIEW_ACCEPT_MUTATION_KEY = "card-review-accept";
export const CARD_ART_TRANSITION_MS = 150;

export const CARD_PRICE_HISTORY_QUERY_KEY = "card-price-history";

export const CARD_PRICE_HISTORY_STALE_MS = 60 * 60 * 1000;

export const CARD_PRICE_HISTORY_SPARKLINE = { width: 192, height: 48, verticalPadding: 6, strokeWidth: 1.5, dotRadius: 3 } as const;
export const CARD_IMAGE_VIEWER_MAX_SCALE = 5;
export const CARD_IMAGE_VIEWER_DOUBLE_TAP_SCALE = 2.5;
export const BULK_MOVE_ROUTE = "/bulk-move";
export const BULK_EXPORT_ROUTE = "/bulk-export";

export const QUICK_ADD_NO_LOCATION = "none";

export const CARD_PRICE_HISTORY_SCRUB_ACTIVATION_OFFSET = 4;

export const CARD_SWIPE_ACTIVATION_OFFSET = 24;
export const CARD_SWIPE_FAIL_OFFSET = 16;
export const CARD_SWIPE_DISTANCE = 80;
export const CARD_SWIPE_MIN_FLING_DISTANCE = 32;
export const CARD_SWIPE_FLING_VELOCITY = 700;
export const CARD_SWIPE_END_OF_LIST_RESISTANCE = 0.2;
export const REVIEW_SWIPE_DISTANCE = 100;
export const REVIEW_SWIPE_LEAVE_MS = 200;
export const REVIEW_SWIPE_MAX_TILT_DEGREES = 12;
export const REVIEW_SWIPE_DECK_MAX_WIDTH = 480;

export const OTHER_SIDE_TILE_WIDTH = 104;
