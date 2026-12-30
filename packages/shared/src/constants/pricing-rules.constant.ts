import type { PriceSource, PriceSourcePricingInput } from "../interfaces/price-source.interface";
import type { PricingInput, PricingRuleMatch } from "../interfaces/pricing-rules.interface";
import { PRICE_SOURCES } from "./price-source.constant";
import { PRICE_SOURCE_DEFINITIONS } from "./price-source-definitions.constant";

export const PRICING_INPUTS = [
  "orgMarket",
  ...PRICE_SOURCES.flatMap((source) => Object.keys(PRICE_SOURCE_DEFINITIONS[source].pricingInputs)),
] as [PricingInput, ...PricingInput[]];

export const PRICE_SOURCE_BY_PRICING_INPUT = Object.fromEntries(
  PRICE_SOURCES.flatMap((source) =>
    Object.keys(PRICE_SOURCE_DEFINITIONS[source].pricingInputs).map((input) => [input, source]),
  ),
) as Record<PriceSourcePricingInput, PriceSource>;

export const PRICING_INPUT_CURRENCIES = Object.fromEntries(
  PRICING_INPUTS.map((input) => [
    input,
    input === "orgMarket" ? null : PRICE_SOURCE_DEFINITIONS[PRICE_SOURCE_BY_PRICING_INPUT[input]].currency,
  ]),
) as Record<PricingInput, string | null>;

export const PRICING_RULE_FINISHES = ["any", "nonfoil", "foil"] as const;
export const PRICING_RULE_TREND_DAYS = [7, 30] as const;

export const PRICING_RULES_MAX = 50;
export const PRICING_RULE_INPUTS_MAX = 3;
export const PRICING_RULE_NAME_MAX_LENGTH = 80;
export const PRICING_RULE_MATCH_VALUES_MAX = 200;
export const PRICING_RULE_MATCH_VALUE_MAX_LENGTH = 100;
export const PRICING_RULE_PRICE_MAX = 1_000_000;
export const PRICING_RULE_LISTING_COUNT_MAX = 1_000_000;
export const PRICING_RULE_ADJUST_PERCENT_MIN = -90;
export const PRICING_RULE_ADJUST_PERCENT_MAX = 1000;
export const PRICING_RULE_TREND_PERCENT_MIN = -100;
export const PRICING_RULE_TREND_PERCENT_MAX = 10_000;
export const PRICING_RULE_MARGIN_PERCENT_MAX = 1000;

export const REPRICE_PREVIEW_MAX_ROWS = 50;

export const FALLBACK_PRICING_RULE_ID = "00000000-0000-4000-8000-000000000000";
export const FALLBACK_PRICING_RULE_NAME = "Everything else";

export const EMPTY_PRICING_RULE_MATCH: PricingRuleMatch = {
  gameKeys: [],
  collectionGuids: [],
  setCodes: [],
  rarities: [],
  finish: "any",
  conditions: [],
  languages: [],
  minBasePrice: null,
  maxBasePrice: null,
  minListingCount: null,
  maxListingCount: null,
  trendDays: 7,
  minTrendPercent: null,
  maxTrendPercent: null,
};
