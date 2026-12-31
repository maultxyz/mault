import {
  CARD_DUPLICATES_SORT_FIELD,
  CARD_PRICE_CHANGE_AMOUNT_SORT_FIELD,
  CARD_PRICE_CHANGE_SORT_FIELD,
  type CardReviewStatus,
} from "@magic-vault/shared";
import { IconAppWindow, IconArrowsMaximize, IconLayoutSidebarRight } from "@tabler/icons-react";
import type {
  CardDetailViewMode,
  CardFilterPanelGroup,
  ExternalCardSourceHost,
} from "@/lib/interfaces/cards";

export const WRAPPED_PREVIOUS_ZONE_RATIO = 0.3;

export const WRAPPED_BLOB_POSITIONS = ["15% 15%", "85% 10%", "10% 95%", "90% 85%"];

export const WRAPPED_GRAIN_OVERLAY =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export const CARD_REVIEW_SEARCH_PARAM = "review";
export const CARD_REVIEW_GRID_PARAM_VALUE = "grid";
export const CARD_GRID_SEARCH_QUERY_PARAM = "q";
export const CARD_GRID_SORT_PARAM = "sort";
export const CARD_GRID_PAGE_PARAM = "page";
export const CARD_FILTER_LIST_SEARCH_PARAMS = {
  colors: "colors",
  rarities: "rarities",
  sets: "sets",
  foilTypes: "foils",
  conditions: "conditions",
  languages: "languages",
} as const;
export const CARD_FILTER_FINISH_PARAM = "finish";
export const CARD_FILTER_MIN_PRICE_PARAM = "minPrice";
export const CARD_FILTER_MAX_PRICE_PARAM = "maxPrice";
export const CARD_FILTER_PRICE_INPUT_DEBOUNCE_MS = 400;
export const CARD_FILTER_BINS_PARAM = "bins";
export const CARD_FILTER_NO_BIN_PARAM_VALUE = "none";
export const CARD_FILTER_NEEDS_ATTENTION_PARAM = "attention";
export const CARD_FILTER_EXPORT_STATUS_PARAM = "export";
export const CARD_FILTER_LEGACY_HIDE_DOWNLOADED_PARAM = "hideDownloaded";
export const CARD_FILTER_MIN_MATCH_PERCENT_PARAM = "minMatch";
export const CARD_FILTER_INTAKE_LOT_PARAM = "thisBuy";
export const CARD_FILTER_LISTING_READINESS_PARAM = "ready";
export const CARD_FILTER_MARKETPLACE_LISTING_PARAM = "listing";
export const CARD_FILTER_MARKETPLACE_LISTING_SEPARATOR = ":";
export const CARD_FILTER_ENABLED_PARAM_VALUE = "1";
export const FLAGGED_CARD_SORT_FIELDS: readonly string[] = [
  CARD_PRICE_CHANGE_SORT_FIELD,
  CARD_PRICE_CHANGE_AMOUNT_SORT_FIELD,
  CARD_DUPLICATES_SORT_FIELD,
];
export const CARD_FILTER_COLOR_MATCH_PARAM = "colorMatch";
export const CARD_FILTER_FIELD_CONDITIONS_PARAM = "props";
export const CARD_FILTER_TEXT_INPUT_DEBOUNCE_MS = 400;
export const CARD_FILTER_PANEL_OPEN_BY_DEFAULT: readonly string[] = ["color", "rarity"];
export const CARD_FILTER_PANEL_SUMMARY_MAX_VALUES = 2;
export const CARD_FILTER_PANEL_GROUPS: readonly CardFilterPanelGroup[] = ["card", "copies", "selling"];
export const CARD_THEN_SORT_NONE_VALUE = "none";

export const CARD_FILTER_SIDEBAR_HIDDEN_STORAGE_KEY = "mault:card-filter-sidebar-hidden";

export const CARD_FILTER_SEARCH_PARAM_NAMES: readonly string[] = [
  ...Object.values(CARD_FILTER_LIST_SEARCH_PARAMS),
  CARD_FILTER_COLOR_MATCH_PARAM,
  CARD_FILTER_FIELD_CONDITIONS_PARAM,
  CARD_FILTER_BINS_PARAM,
  CARD_FILTER_NEEDS_ATTENTION_PARAM,
  CARD_FILTER_EXPORT_STATUS_PARAM,
  CARD_FILTER_LEGACY_HIDE_DOWNLOADED_PARAM,
  CARD_FILTER_MIN_MATCH_PERCENT_PARAM,
  CARD_FILTER_INTAKE_LOT_PARAM,
  CARD_FILTER_MARKETPLACE_LISTING_PARAM,
  CARD_FILTER_LISTING_READINESS_PARAM,
  CARD_FILTER_FINISH_PARAM,
  CARD_FILTER_MIN_PRICE_PARAM,
  CARD_FILTER_MAX_PRICE_PARAM,
];
export const REVIEW_QUEUE_MAX_PAGES = 20;

export const DETAIL_PREFETCH_COUNT = 3;

export const DETAIL_PREFETCH_STALE_MS = 30 * 1000;

export const CARD_SEARCH_ALL_SETS = "all";
export const CARD_CORRECTION_INLINE_GRID_CLASS =
  "grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]";
export const REVIEW_LAYOUT_WITH_SCAN_COLUMNS_CLASS =
  "@5xl:grid-cols-[minmax(0,36rem)_minmax(20rem,1fr)]";
export const REVIEW_LAYOUT_WITHOUT_SCAN_COLUMNS_CLASS =
  "@5xl:grid-cols-[minmax(0,18rem)_minmax(20rem,1fr)]";
export const SIMILAR_MATCHES_ACCORDION_VALUE = "similar-matches";
export const SMALL_MATCH_CARD_WIDTH_CLASS = "w-64 max-md:w-56";
export const LARGE_MATCH_CARD_WIDTH_CLASS = "w-56 max-md:w-36";
export const CARD_DETAIL_TOP_BAR_CLASS =
  "sticky top-0 z-10 bg-background/80 backdrop-blur-2xl border-b p-2 flex items-center justify-between gap-2";
export const CARD_DETAIL_TOP_BAR_TITLE_CLASS =
  "flex min-w-0 flex-1 items-center gap-2 animate-in fade-in-0 motion-reduce:animate-none";
export const CARD_DETAIL_SCROLL_CLASS =
  "@container flex-1 min-h-0 overflow-y-auto p-4 md:px-3 md:py-2 flex flex-col gap-5 md:gap-2";
export const CARD_DETAIL_BODY_COLUMNS_CLASS = "@3xl:grid-cols-[auto_minmax(0,1fr)]";
export const CARD_DETAIL_IMAGES_CLASS =
  "flex flex-wrap gap-3 items-start @3xl:flex-col @6xl:flex-row max-md:grid max-md:grid-cols-2";
export const CARD_DETAIL_OVERLAY_IMAGES_CLASS = "@3xl:flex-row @3xl:flex-nowrap";
export const CARD_DETAIL_SECTIONS_CLASS = "flex flex-col gap-6 md:gap-4 min-w-0";
export const CARD_DETAIL_IMAGE_WIDTH_CLASS = "w-56 max-md:w-full";
export const CARD_DETAIL_MOBILE_THUMB_CLASS = "w-24 shrink-0";
export const CARD_ATTRIBUTE_CHIP_CLASS =
  "inline-flex h-9 max-w-full min-w-0 items-center gap-1.5 rounded-lg bg-foreground/6 px-3 text-sm font-medium whitespace-nowrap text-foreground [&>svg]:size-3.5 [&>svg]:shrink-0";
export const CARD_DETAIL_SKELETON_CHIP_WIDTH_CLASSES = ["w-32", "w-24", "w-20", "w-16"] as const;
export const CARD_DETAIL_STATUS_TONE_CLASSES = {
  warning: "text-warning-foreground",
  success: "text-success-foreground",
  info: "text-info-foreground",
  secondary: "text-foreground/70",
} as const;
export const CARD_DETAIL_ACTION_BAR_CLASS = "shrink-0 bg-background/80 backdrop-blur-2xl p-2 border-t";
export const CARD_DETAIL_ACTION_ROW_CLASS =
  "flex flex-wrap gap-2 items-center w-full max-md:gap-1.5 max-md:[&>*]:flex-1";
export const CARD_DETAIL_SKELETON_SECTION_COUNT = 3;

export const CONFIDENT_MATCH_PERCENT = 80;

export const CARD_REVIEW_STATUS_BORDER_CLASS: Record<CardReviewStatus, string> = {
  reviewed: "border-transparent",
  needsAttention: "border-dashed border-warning-strong",
};

export const CARD_PRICE_HISTORY_QUERY_KEY = "card-price-history";

export const CARD_PRICE_HISTORY_STALE_MS = 60 * 60 * 1000;

export const CARD_PRICE_HISTORY_SPARKLINE = { width: 192, height: 48, verticalPadding: 6, strokeWidth: 1.5 } as const;

export const EXTERNAL_CARD_SOURCE_HOSTS: ExternalCardSourceHost[] = [
  { hostname: "scryfall.com" },
  { hostname: "scryfall.io" },
  { hostname: "moxfield.com" },
  { hostname: "moxfield.net" },
  { hostname: "archidekt.com" },
  { hostname: "storage.googleapis.com", pathPrefix: "/archidekt-card-images/" },
];

export const EXTERNAL_CARD_DROP_DATA_TYPES = ["text/uri-list", "text/html"];

export const EXTERNAL_CARD_NAME_MAX_LENGTH = 200;

export const QUICK_ADD_NO_LOCATION = "none";

export const CARD_DETAIL_VIEW_MODES = ["page", "drawer", "modal"] as const;

export const DEFAULT_CARD_DETAIL_VIEW_MODE: CardDetailViewMode = "page";

export const CARD_DETAIL_VIEW_MODE_ICONS = {
  page: IconArrowsMaximize,
  drawer: IconLayoutSidebarRight,
  modal: IconAppWindow,
} as const;

export const CARD_DETAIL_OVERLAY_CLASSES = {
  drawer:
    "top-2 right-2 bottom-2 left-auto flex h-auto w-[calc(100%-1rem)] max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl data-open:slide-in-from-right-8 data-closed:slide-out-to-right-8",
  modal:
    "flex h-[calc(100dvh-4rem)] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl",
} as const;

export const REMEMBERED_CARD_VIEW_STORAGE_KEY_PREFIX = "mault:card-view:";
export const CARD_PRINTINGS_INITIAL_ROWS = 8;
export const CARD_PRINTINGS_MORE_ROWS = 24;
export const CARD_PRINTINGS_SKELETON_ROWS = 4;
export const CARD_PRINTINGS_ALL_SETS = "all";

export const CARD_SWIPE_ACTIVATION_PX = 16;
export const CARD_SWIPE_DISTANCE_PX = 80;
export const CARD_SWIPE_END_OF_LIST_RESISTANCE = 0.2;
export const CARD_SWIPE_RETURN_TRANSITION = "transform 200ms ease-out";
export const CARD_SWIPE_IGNORED_TARGETS = 'input, textarea, select, [role="slider"], [contenteditable="true"]';
export const CARD_SWIPE_SURFACE_CLASS = "touch-pan-y touch-pinch-zoom";
export const REVIEW_SWIPE_DISTANCE_PX = 100;
export const REVIEW_SWIPE_LEAVE_MS = 200;
export const REVIEW_SWIPE_MAX_TILT_DEGREES = 12;
export const REVIEW_SWIPE_BADGE_CLASS =
  "pointer-events-none absolute top-3 z-10 flex items-center gap-1 rounded-lg border px-3 py-1.5 text-base font-semibold";
export const REVIEW_SWIPE_IMAGE_BUTTON_CLASS =
  "relative aspect-[2.5/3.5] w-full overflow-hidden rounded-lg bg-muted outline-none focus-visible:ring-2 focus-visible:ring-primary";
export const FOCUS_REVEALED_CLASS = "not-focus-within:sr-only";

export const OTHER_SIDE_ACCORDION_VALUE = "other-side";
export const OTHER_SIDE_SECTION_CLASS = "rounded-card border-b-0 bg-foreground/6 px-3 py-2 md:px-2.5 md:py-1.5";
export const OTHER_SIDE_PICKER_STRIP_CLASS = "flex gap-2 overflow-x-auto p-1";
export const OTHER_SIDE_STRIP_TILE_CLASS = "w-24 shrink-0 bg-card";
export const OTHER_SIDE_PICKER_GRID_CLASS = "grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2";
