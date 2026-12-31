import type { PRICE_SOURCE_DEFINITIONS } from "../constants/price-source-definitions.constant";
import type { FeatureFlagKey } from "./feature-flags.interface";

type PriceSourceDefinitions = typeof PRICE_SOURCE_DEFINITIONS;

export type PriceSource = keyof PriceSourceDefinitions;

export type PriceSourcePriceKey = PriceSourceDefinitions[PriceSource]["fields"]["price"];

export type PriceSourceFoilPriceKey = PriceSourceDefinitions[PriceSource]["fields"]["priceFoil"];

export type PriceSourcePricingInput = {
  [Source in PriceSource]: keyof PriceSourceDefinitions[Source]["pricingInputs"];
}[PriceSource];

export type PricingInputFigure = "market" | "low" | "conditionMarket" | "trend" | "avg7" | "avg30";

export interface PriceSourceDefinition {
  name: string;
  currency: string;
  symbol: string;
  fields: { price: string; priceFoil: string };
  ruleField: string;
  gameKeys: readonly string[] | null;
  pricesEveryLanguage: boolean;
  hasStampPrices: boolean;
  releaseFlag: FeatureFlagKey | null;
  fallbackForOlderApps: string | null;
  pricingInputs: Readonly<Record<string, PricingInputFigure>>;
}

export interface PriceChangeSinceScan {
  percentLabel: string;
  direction: "up" | "down";
}

export interface PriceSourceFields {
  price: PriceSourcePriceKey;
  priceFoil: PriceSourceFoilPriceKey;
  currency: string;
  symbol: string;
}

export interface TcgplayerHeadlinePrices {
  price: number | null;
  foilPrice: number | null;
  priceAtScan: number | null;
  foilPriceAtScan: number | null;
  isConditionPrice: boolean;
  isLowestListing: boolean;
  isFoilLowestListing: boolean;
}

export interface CardRegularAndFoilPrices {
  regular: number | null;
  foil: number | null;
}
