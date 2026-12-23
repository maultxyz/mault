import type { PRICING_ATTENTION_VIEWS } from "../constants/pricing-attention.constant";
import type { PricingRuleLimit } from "./pricing-rules.interface";

export type PricingAttentionView = (typeof PRICING_ATTENTION_VIEWS)[number];

export type PricingAttentionCounts = Record<PricingAttentionView, number>;

export interface PricingAttentionEntry {
  scanId: string;
  collectionGuid: string;
  cardName: string;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  condition: string | null;
  previousPrice: number | null;
  nextPrice: number | null;
  currency: string;
  ruleId: string | null;
  limit: PricingRuleLimit | null;
}

export interface PricingAttentionPage {
  entries: PricingAttentionEntry[];
  total: number;
  page: number;
  pageSize: number;
  latestHeldAt: string | null;
}

export interface ResolvedHeldPrices {
  resolvedCount: number;
}
