import { MARKETPLACE_LISTED_TAGS } from "./marketplaces.constant";

export const READY_TO_LIST_CARD_TAG = "readyToList";

export const BUSINESS_CARD_TAGS = [READY_TO_LIST_CARD_TAG, ...MARKETPLACE_LISTED_TAGS] as const;

export const CARD_TAGS = ["downloaded", "reviewed", "corrected", ...BUSINESS_CARD_TAGS] as const;

export const DEPRECATED_CARD_TAGS: readonly string[] = ["downloaded"];

export const EXPORT_STATUS_FILTERS = ["exported", "notExported"] as const;

export const LISTING_READINESS_FILTERS = ["ready", "notReady"] as const;
