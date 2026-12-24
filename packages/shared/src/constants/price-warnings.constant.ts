import type { PriceWarningSettings } from "../interfaces/price-warnings.interface";

export const PRICE_WARNING_PERCENT_MIN = 1;
export const PRICE_WARNING_PERCENT_MAX = 1000;
export const PRICE_WARNING_AMOUNT_MIN = 0.01;
export const PRICE_WARNING_AMOUNT_MAX = 1_000_000;
export const PRICE_WARNINGS_PAGE_SIZE = 50;

export const DEFAULT_PRICE_WARNING_SETTINGS: PriceWarningSettings = {
  isEnabled: false,
  percent: 20,
  amount: null,
  minPrice: 1,
  holdsLargeChanges: false,
};
