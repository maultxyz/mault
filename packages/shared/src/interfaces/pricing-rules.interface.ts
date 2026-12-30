import type { BulkJobQueued } from "./bulk-jobs.interface";
import type {
  PRICING_RULE_FINISHES,
  PRICING_RULE_TREND_DAYS,
} from "../constants/pricing-rules.constant";
import type { CardCondition } from "./card-condition.interface";
import type { PriceSourcePricingInput } from "./price-source.interface";
import type { CardLanguage } from "./card-language.interface";
import type { Collection } from "./collections.interface";
import type { PriceLabelRoundingMode } from "./price-labels.interface";

export type PricingInput = "orgMarket" | PriceSourcePricingInput;

export type PricingRuleFinish = (typeof PRICING_RULE_FINISHES)[number];

export type PricingRuleTrendDays = (typeof PRICING_RULE_TREND_DAYS)[number];

export interface PricingRuleMatch {
  gameKeys: string[];
  collectionGuids: string[];
  setCodes: string[];
  rarities: string[];
  finish: PricingRuleFinish;
  conditions: CardCondition[];
  languages: CardLanguage[];
  minBasePrice: number | null;
  maxBasePrice: number | null;
  minListingCount: number | null;
  maxListingCount: number | null;
  trendDays: PricingRuleTrendDays;
  minTrendPercent: number | null;
  maxTrendPercent: number | null;
}

export interface PricingRulePrice {
  inputs: PricingInput[];
  adjustPercent: number;
  adjustAmount: number;
  floorInput: PricingInput | null;
  minPrice: number | null;
  maxPrice: number | null;
  minMarginOverCostPercent: number | null;
  rounding: PriceLabelRoundingMode;
}

export interface PricingRule {
  id: string;
  name: string;
  isEnabled: boolean;
  match: PricingRuleMatch;
  price: PricingRulePrice;
}

export type PricingInputValues = Record<PricingInput, number | null>;

export interface RepriceCardInputs {
  gameKey: string;
  collectionGuid: string | null;
  setCode: string | null;
  rarity: string | null;
  isFoil: boolean;
  condition: CardCondition | null;
  language: string | null;
  prices: PricingInputValues;
  listingCount: number | null;
  trendPercent: Record<PricingRuleTrendDays, number | null>;
  cost: number | null;
}

export type PricingRuleLimit = "floorInput" | "minPrice" | "maxPrice" | "cost";

export interface PricingRulePriceSteps {
  input: PricingInput;
  startPrice: number;
  adjustedPrice: number;
  limit: PricingRuleLimit | null;
  limitedPrice: number;
  finalPrice: number;
}

export interface PricingRuleResult {
  price: number;
  ruleId: string;
  limit: PricingRuleLimit | null;
}

export type PricedCollection = Pick<Collection, "guid" | "name" | "game" | "isPrivate">;

export interface PricedCollectionOption {
  guid: string;
  name: string | null;
}

export interface RepriceScope {
  collectionGuid?: string;
  scanIds?: string[];
}

export interface RepriceChange {
  scanId: string;
  name: string;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  condition: CardCondition | null;
  previousPrice: number | null;
  nextPrice: number | null;
  ruleId: string | null;
}

export interface PricingRuleCardCount {
  ruleId: string;
  count: number;
}

export interface RepriceRuleCount extends PricingRuleCardCount {
  changedCount: number;
}

export interface RepriceSummary extends BulkJobQueued {
  currency: string;
  cardCount: number;
  changedCount: number;
  unmatchedCount: number;
  totalBefore: number;
  totalAfter: number;
  ruleCounts: RepriceRuleCount[];
  changes: RepriceChange[];
  isApplied: boolean;
  runId?: string | null;
}

export interface PricingRuleDescriptionContext {
  translate: (key: string, values?: Record<string, string | number>) => string;
  formatPrice: (value: number) => string;
  gameName: (gameKey: string) => string;
  collectionName: (collectionGuid: string) => string;
}

export interface PricingRuleDescription {
  cards: string[];
  price: string[];
  limits: string[];
}

export interface RevertedReprice extends BulkJobQueued {
  revertedCount: number;
}
