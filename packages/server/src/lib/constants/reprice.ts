import type { RepriceOptions } from "../interfaces/reprice";

export const REPRICE_PAGE_SIZE = 1000;
export const REPRICE_PREVIEW_OPTIONS: RepriceOptions = {
  apply: false,
  onlyUnpriced: false,
  changeSource: "reprice",
  audit: null,
};
export const PRICING_PIPELINE_DISABLED_MESSAGE = "The pricing pipeline is not available yet.";
export const PRICING_PIPELINE_INVALID_MESSAGE = "Invalid pricing settings.";
export const REPRICE_UPDATE_CHUNK_SIZE = 500;
export const REPRICE_CHANGES_TRIM_FACTOR = 4;
export const NEW_CARD_PRICING_DELAY_MS = 3000;
export const NEW_CARD_PRICING_FEATURE_CACHE_VARIANT_KEY = "businessTools";
export const REPRICE_RUN_NOT_FOUND_MESSAGE = "There are no price changes from this reprice to undo.";
export const REPRICE_RUN_ALREADY_REVERTED_MESSAGE = "This reprice was already undone.";

export const PRICING_INPUTS_READ_FROM_SOURCE_RECORDS: readonly string[] = ["tcgMarket"];
