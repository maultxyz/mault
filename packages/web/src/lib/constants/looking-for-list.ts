import type { SettingsSectionSkeletonProps } from "@/lib/interfaces/skeletons";

export const LOOKING_FOR_LIST_QUERY_KEY = "looking-for-list";
export const PUBLIC_LOOKING_FOR_QUERY_KEY = "public-looking-for";
export const LOOKING_FOR_CARD_SEARCH_QUERY_KEY = "looking-for-card-search";
export const LOOKING_FOR_DEFAULT_LANGUAGE = "en";
export const LOOKING_FOR_SEARCH_MIN_LENGTH = 2;
export const LOOKING_FOR_SEARCH_QUERY_MAX_LENGTH = 100;
export const LOOKING_FOR_SHOP_CATALOG_PATH = "shop-catalog/looking-for";
export const LOOKING_FOR_TRADE_LINK_PATH_SUFFIX = "/trade-offers/looking-for";
export const LOOKING_FOR_SETTINGS_SKELETON_SECTIONS: readonly SettingsSectionSkeletonProps[] = [
  { fields: 4, hasAction: true },
];
export const PUBLIC_BROWSE_VIEW_PARAM = "view";
export const PUBLIC_BROWSE_VIEWS = ["cards", "lookingFor"] as const;
export const PUBLIC_BROWSE_LOOKING_FOR_VIEW_PARAM_VALUE = "looking-for";
