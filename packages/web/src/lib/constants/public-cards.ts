import { WATCH_DISPLAY_PATH_SEGMENT, WATCH_PATH_PREFIX } from "@magic-vault/shared";
import type { PublicCatalogMode } from "@/lib/interfaces/public-cards";
export const PUBLIC_CARD_FILTER_LEGEND_CLASS = "mb-1.5 text-xs font-semibold text-foreground/70";
export const PUBLIC_CARD_FILTER_LABEL_CLASS = "flex min-w-0 flex-1 items-center gap-2 text-control";
export const PUBLIC_CARD_FILTER_COUNT_CLASS = "ml-auto shrink-0 text-xs text-foreground/70 tabular-nums";
export const PUBLIC_CARD_FILTER_SEARCHABLE_MIN_OPTIONS = 8;
export const PUBLIC_PAGE_TINT_CLASS =
  "bg-[color-mix(in_srgb,var(--primary)_10%,var(--sidebar))] dark:bg-[color-mix(in_srgb,var(--primary)_20%,var(--sidebar))]";
export const PUBLIC_PAGE_SHELL_CLASS = `flex h-dvh flex-col outline-none ${PUBLIC_PAGE_TINT_CLASS}`;
export const PUBLIC_PAGE_HEADER_CLASS =
  "grid shrink-0 grid-cols-1 items-center gap-2.5 px-4 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] md:grid-cols-[minmax(0,1fr)_minmax(0,36rem)_minmax(0,1fr)] md:gap-3 md:px-3 md:py-2.5";
export const PUBLIC_PAGE_PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-card border-t bg-background";
export const PUBLIC_PAGE_SIDEBAR_CLASS =
  "hidden w-64 shrink-0 overflow-y-auto border-r px-3 py-3 md:flex md:flex-col md:gap-5 lg:w-72";
export const PUBLIC_PAGE_FOOTER_CLASS =
  "hidden shrink-0 items-center justify-end border-t px-3 py-1 md:flex";
export const PUBLIC_COMPOSER_CLASS = "mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 md:gap-3 md:px-3";
export const PUBLIC_COMPOSER_SUBMIT_BAR_CLASS =
  "sticky bottom-0 z-20 mt-auto flex flex-col gap-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]";
export const PUBLIC_CARD_DETAIL_OVERLAY_CLASS =
  "top-0 right-0 bottom-0 left-auto flex h-auto w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-none data-open:slide-in-from-right-8 data-closed:slide-out-to-right-8 motion-reduce:animate-none md:top-2 md:right-2 md:bottom-2 md:w-[calc(100%-1rem)] md:max-w-3xl md:rounded-xl";
export const PUBLIC_CARD_COPIES_SHOWN = 6;
export const PUBLIC_CARD_COPIES_REQUEST_SIZE = 24;
export const PUBLIC_CARD_PARAM = "card";
export const PUBLIC_CARDS_LOADING_TILE_COUNT = 18;
export const PUBLIC_CARDS_LOADING_FILTER_GROUP_COUNT = 4;
export const PUBLIC_CARDS_LOADING_FILTER_OPTION_COUNT = 3;
export const PUBLIC_CARDS_SOURCE_PATHS = {
  catalog: "shop-catalog",
  watch: "monitor-link/browse",
  storage: "storage-share-link/browse",
  card: "card-share-link/browse",
  profile: "org-profile",
} as const;
export const PUBLIC_CARDS_QUERY_KEY = "public-cards";
export const PUBLIC_CARD_QUERY_KINDS_REFRESHED_BY_SCANS = ["cards", "facets"];
export const PUBLIC_TRADE_OFFER_PARAM = "trade";
export const PUBLIC_TRADE_OFFER_PARAM_VALUE = "1";
export const PUBLIC_CATALOG_MODE_PARAM = "mode";
export const PUBLIC_CATALOG_TRADE_MODE: PublicCatalogMode = "trade";
export const PUBLIC_CATALOG_RESERVE_MODE: PublicCatalogMode = "reserve";
export const PUBLIC_CARD_SEARCH_QUERY_PARAM = "q";
export const PUBLIC_CARD_SORT_PARAM = "sort";
export const PUBLIC_CARD_GAME_PARAM = "game";
export const PUBLIC_CARD_PAGE_PARAM = "page";
export const PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS = {
  sets: "sets",
  rarities: "rarities",
  colors: "colors",
  foilTypes: "foils",
  conditions: "conditions",
  languages: "languages",
} as const;
export const PUBLIC_CARD_FINISH_PARAM = "finish";
export const PUBLIC_CARD_MIN_PRICE_PARAM = "minPrice";
export const PUBLIC_CARD_MAX_PRICE_PARAM = "maxPrice";
export const PUBLIC_CARD_PARAM_NAMES_CLEARED_ON_TEXT_CHANGE: readonly string[] =
  [PUBLIC_CARD_PAGE_PARAM];
export const PUBLIC_CARD_VIEW_STATE_PARAM_NAMES: readonly string[] = [
  ...Object.values(PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS),
  PUBLIC_CARD_SORT_PARAM,
  PUBLIC_CARD_GAME_PARAM,
  PUBLIC_CARD_FINISH_PARAM,
];

export const PUBLIC_CARDS_RATE_LIMITED_STATUS = 429;

export const PUBLIC_CARD_DETAIL_SKELETON_FIELD_ROWS = 5;
export const WATCH_DISPLAY_RECENT_CARD_COUNT = 10;
export const WATCH_DISPLAY_CARD_COUNT = WATCH_DISPLAY_RECENT_CARD_COUNT + 1;
export const WATCH_LINK_RECHECK_DELAY_MS = 10_000;

export const WATCH_DISPLAY_ROUTE_PATH = `${WATCH_PATH_PREFIX}/:collectionGuid/${WATCH_DISPLAY_PATH_SEGMENT}`;
