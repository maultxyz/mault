import type { CardSearchPage } from "@magic-vault/shared";
import type { LookingForImportFormValues } from "@/lib/interfaces/looking-for";
import type { TradeLinkRef } from "@/lib/interfaces/trade";

export const LOOKING_FOR_LIST_QUERY_KEY = "looking-for-list";
export const LOOKING_FOR_LIST_API_PATH = "/api/looking-for-list";
export const LOOKING_FOR_CARD_SEARCH_QUERY_KEY = "looking-for-card-search";
export const LOOKING_FOR_CARD_SEARCH_MIN_LENGTH = 2;
export const LOOKING_FOR_CARD_PICKER_PATH = "/settings/looking-for-add";
export const LOOKING_FOR_ADD_PATH = "/looking-for-add";
export const LOOKING_FOR_IMPORT_PATH = "/looking-for-import";
export const LOOKING_FOR_IMPORT_PREVIEW_QUERY_KEY = "looking-for-import-preview";
export const LOOKING_FOR_IMPORT_DEFAULT_VALUES: LookingForImportFormValues = { text: "" };
export const LOOKING_FOR_LIBRARY_ROUTE = {
  pathname: "/collections",
  params: { view: "lookingFor" },
} as const;
export const LOOKING_FOR_CHANGE_MUTATION_KEY = "looking-for-change";
export const LOOKING_FOR_ALL_GAMES_VALUE = "all";
export const LOOKING_FOR_SKELETON_ROWS = 6;
export const LOOKING_FOR_SETTINGS_KEY = "lookingFor";
export const LOOKING_FOR_THUMBNAIL_WIDTH = 40;
export const TRADE_LINK_LOOKING_FOR_QUERY_KEY = "trade-link-looking-for";
export const TRADE_LINK_LOOKING_FOR_STALE_MS = 60_000;
export const EMPTY_LOOKING_FOR_CARD_SEARCH_PAGE: CardSearchPage = { cards: [], nextOffset: null };
export const TRADE_SCREEN_TABS = ["offer", "lookingFor"] as const;
export const NO_TRADE_LINK: TradeLinkRef = { kind: "collection", guid: "", token: "" };
