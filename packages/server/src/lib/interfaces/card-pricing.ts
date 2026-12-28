import type { PriceLabelRoundingMode, SellPriceConfig } from "@magic-vault/shared";

export interface AdjustedMarketPriceOptions {
  rounding: PriceLabelRoundingMode;
  maxPrice: number | null;
  priceWhenNotPositive: "market" | "zero";
}

export interface SellPriceSqlContext {
  config: SellPriceConfig;
  currency: string;
}
