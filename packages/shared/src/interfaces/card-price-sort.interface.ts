export type CardPriceSortCurrency = "USD" | "EUR";

export type CardPriceSortLabels = Record<CardPriceSortCurrency, string> & {
  priceChange?: string;
  duplicates?: string;
};
