import type { CardCondition } from "./card-condition.interface";
import type { PricingAttentionCounts } from "./pricing-attention.interface";
import type { PricingRuleCardCount, PricingRulePriceSteps, RepriceRuleCount } from "./pricing-rules.interface";

export interface PricingTestCard {
  scanId: string;
  collectionGuid: string;
  cardName: string;
  setCode: string | null;
  collectorNumber: string | null;
  imageUrl: string | null;
  isFoil: boolean;
  condition: CardCondition;
}

export interface PricingTestCards {
  cards: PricingTestCard[];
}

export interface PricingInventorySummary {
  ruleCounts: PricingRuleCardCount[];
  attention?: PricingAttentionCounts;
}

export interface PricingPipelineExample extends PricingTestCard {
  conditionPercent: number;
  usesConditionMarketPrice?: boolean;
  nearMintPrice: number | null;
  marketPrice: number | null;
  ruleId: string | null;
  steps: PricingRulePriceSteps | null;
  hasFixedPrice: boolean;
  sellPrice: number | null;
  currentSellPrice: number | null;
  buyPrice: number;
}

export interface PricingPipelineInventory {
  cardCount: number;
  changedCount: number;
  totalBefore: number;
  totalAfter: number;
  ruleCounts: RepriceRuleCount[];
}

export interface PricingPipeline {
  currency: string;
  currentCurrency: string;
  example: PricingPipelineExample | null;
  inventory: PricingPipelineInventory | null;
}
