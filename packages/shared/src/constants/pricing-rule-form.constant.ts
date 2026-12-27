import type { PricingRuleTemplate } from "../interfaces/pricing-rule-form.interface";
import type { PricingRuleFormValues } from "../schemas/pricing-rule-form.schema";

export const PRICING_RULE_CARD_SCOPES = ["all", "some"] as const;
export const PRICING_RULE_ADJUST_DIRECTIONS = ["none", "lower", "raise"] as const;
export const PRICING_RULE_ADJUST_UNITS = ["percent", "amount"] as const;
export const PRICING_RULE_LOWER_PERCENT_MAX = 90;
export const PRICING_RULE_FALLBACK_SLOTS = 2;
export const PRICING_RULE_EXAMPLE_MARKET_PRICES = [0.5, 5, 25, 100] as const;

export const PRICING_RULE_TEMPLATE_KEYS = [
  "undercut",
  "bulkMinimum",
  "protectMargin",
  "premiumFoils",
  "scratch",
] as const;

export const PRICING_RULE_FORM_DEFAULT_VALUES: PricingRuleFormValues = {
  name: "",
  isEnabled: true,
  coversAllCards: true,
  gameKey: "",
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
  startFrom: "orgMarket",
  fallbackInputs: [],
  adjustDirection: "none",
  adjustValue: null,
  adjustUnit: "percent",
  floorInput: null,
  minPrice: null,
  maxPrice: null,
  minMarginOverCostPercent: null,
  rounding: "none",
};

export const PRICING_RULE_TEMPLATES: readonly PricingRuleTemplate[] = [
  {
    key: "undercut",
    values: { adjustDirection: "lower", adjustValue: 5, adjustUnit: "percent", rounding: "ninetyNine" },
  },
  { key: "bulkMinimum", values: { coversAllCards: false, maxBasePrice: 0.5, minPrice: 0.25 } },
  { key: "protectMargin", values: { minMarginOverCostPercent: 20 } },
  {
    key: "premiumFoils",
    values: { coversAllCards: false, finish: "foil", adjustDirection: "raise", adjustValue: 10, adjustUnit: "percent" },
  },
  { key: "scratch", values: {} },
];
