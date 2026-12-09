export type CardPriceSortCurrency = "USD" | "EUR";

export type CardPriceSortLabels = Record<CardPriceSortCurrency, string> & {
  priceChange?: string;
  priceChangeAmount?: string;
  duplicates?: string;
};
