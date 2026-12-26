import type {
  LookingForImportFormValues,
  PublicLookingForSource,
} from "@/lib/interfaces/looking-for-list";
import type { SettingsSectionSkeletonProps, TableSkeletonColumn } from "@/lib/interfaces/skeletons";

export const LOOKING_FOR_LIST_QUERY_KEY = "looking-for-list";
export const PUBLIC_LOOKING_FOR_QUERY_KEY = "public-looking-for";
export const LOOKING_FOR_CARD_SEARCH_QUERY_KEY = "looking-for-card-search";
export const LOOKING_FOR_IMPORT_PREVIEW_QUERY_KEY = "looking-for-import-preview";
export const LOOKING_FOR_PATH = "/app/looking-for";
export const LOOKING_FOR_IMPORT_PATH = "/app/looking-for/import";
export const LOOKING_FOR_IMPORT_DEFAULT_VALUES: LookingForImportFormValues = { text: "" };
export const LOOKING_FOR_IMPORT_FIELDS = [
  "name",
  "setCode",
  "setName",
  "collectorNumber",
  "language",
] as const;
export const LOOKING_FOR_CHANGE_MUTATION_KEY = "looking-for-change";
export const LOOKING_FOR_ALL_GAMES_VALUE = "all";
export const LOOKING_FOR_TABLE_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { isThumbnail: true, barClassName: "", className: "max-w-10" },
  { barClassName: "w-40" },
  { barClassName: "w-28" },
  { barClassName: "w-16", alignsEnd: true },
];
export const LOOKING_FOR_MOST_WANTED_GRID_CLASS =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-[repeat(auto-fill,9rem)] md:gap-2";
export const LOOKING_FOR_MOST_WANTED_SKELETON_COUNT = 5;
export const LOOKING_FOR_DEFAULT_LANGUAGE = "en";
export const LOOKING_FOR_SEARCH_MIN_LENGTH = 2;
export const LOOKING_FOR_SEARCH_QUERY_MAX_LENGTH = 100;
export const LOOKING_FOR_SHOP_CATALOG_PATH = "shop-catalog/looking-for";
export const LOOKING_FOR_TRADE_LINK_PATH_SUFFIX = "/trade-offers/looking-for";
export const LOOKING_FOR_SETTINGS_SKELETON_SECTIONS: readonly SettingsSectionSkeletonProps[] = [
  { fields: 4, hasAction: true },
];
export const NO_LOOKING_FOR_SOURCE: PublicLookingForSource = { path: "", params: {} };
export const PUBLIC_BROWSE_VIEW_PARAM = "view";
export const PUBLIC_BROWSE_VIEWS = ["cards", "lookingFor"] as const;
export const PUBLIC_BROWSE_LOOKING_FOR_VIEW_PARAM_VALUE = "looking-for";
