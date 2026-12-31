import type { PriceSource } from "./price-source.interface";

export type CardPriceSortCurrency = "USD" | "EUR";

export type CardPriceSortLabels = Record<CardPriceSortCurrency, string> & {
  priceSources?: Partial<Record<PriceSource, string>>;
  priceChange?: string;
  priceChangeAmount?: string;
  duplicates?: string;
};
