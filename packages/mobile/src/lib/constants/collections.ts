import { EMPTY_CARD_FILTERS, type CollectionCardsQuery } from "@magic-vault/shared";
import type { CardViewMode, CollectionScanTimeline } from "@/lib/interfaces/collections";
export const UNFILTERED_CARDS_QUERY: CollectionCardsQuery = {
  search: "",
  sort: null,
  filters: EMPTY_CARD_FILTERS,
  grouped: true,
};
export const COLLECTION_EMPTY_GUIDS_SEPARATOR = ",";
export const COLLECTION_EMPTY_MODES = ["move", "delete"] as const;
export const COLLECTION_EMPTY_BULK_KEYWORD = "delete";
export const SEARCH_DEBOUNCE_MS = 300;
export const LIST_END_THRESHOLD = 1.5;
export const CARD_GRID_LIST_WINDOW_SIZE = 11;
export const CARD_GRID_COLUMNS = 3;
export const CARD_ASPECT_RATIO = 2.5 / 3.5;
export const NO_LISTED_MARKETPLACES: readonly string[] = [];
export const NO_EXTRA_CAPTIONS: readonly string[] = [];
export const CARD_GRID_GAP_X = 12;
export const CARD_GRID_GAP_Y = 20;
export const CARD_GRID_GUTTER = 16;
export const SCAN_BUTTON_LABEL_HIDE_OFFSET = 48;

export const CARD_VIEW_MODES: readonly CardViewMode[] = ["list", "grid"];
export const SCAN_TIMELINE_LIST_HEADER_OFFSET = 1;
export const SCAN_TIMELINE_HEADER_BLUR_TINT = "systemThinMaterial";
export const SCAN_TIMELINE_HEADER_BLUR_INTENSITY = 80;
export const COLLECTION_SCAN_TIMELINE_KEY = "mault:collection-scan-timeline";
export const COLLECTION_SCAN_TIMELINE_OPTIONS: readonly CollectionScanTimeline[] = ["off", "day", "hour"];
export const STORAGE_CARD_VIEW_MODE_KEY = "mault:storage-card-view-mode";
export const COLLECTION_SEARCH_MIN_COUNT = 5;
export const UNMATCHED_LIST_PAGE_SIZE = 30;
export const COLLECTION_CSV_IMPORT_MIME_TYPES = ["text/csv", "text/comma-separated-values", "text/tab-separated-values", "text/plain", "application/csv", "application/vnd.ms-excel"];
export const SET_FILTER_CHIPS_MAX = 40;
export const SET_FILTER_SEARCH_MIN_COUNT = 8;
export const MIN_MATCH_PERCENT_FILTER_OPTIONS = [0, 50, 70, 80, 90, 95];
export const COLLECTION_CARD_SIZE_KEY = "mault:collection-card-size";
export const CARD_SIZE_GRID_COLUMNS = { small: 4, medium: 3, large: 2 } as const;
export const CARD_SIZES = ["small", "medium", "large"] as const;
export const QUICK_FILTER_PICKER_MIN_OPTIONS = 2;
