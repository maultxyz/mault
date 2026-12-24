import { SPACING } from "@/lib/constants/theme";

export const CANDIDATE_THUMB_WIDTH = 168;
export const CANDIDATE_THUMB_SMALL_WIDTH = 104;
export const LARGE_CANDIDATE_CARDS_KEY = "mault:large-candidate-cards";
export const CANDIDATE_SECTION_PADDING = SPACING.md;
export const PRICE_TABLE_COLUMN_WIDTH = 84;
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

export const QUICK_ADD_NO_LOCATION = "none";
