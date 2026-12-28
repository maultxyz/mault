import type { PricingRuleLimit } from "@magic-vault/shared";

export interface PricingAttentionRow extends Record<string, unknown> {
  scan_id: string;
  collection_guid: string;
  card_name: string | null;
  card_set: string | null;
  card_collector_number: string | null;
  is_foil: boolean | null;
  condition: string | null;
  previous_price: number | string | null;
  next_price: number | string | null;
  rule_id: string | null;
  rule_limit: PricingRuleLimit | null;
}

export interface HeldPriceRow extends Record<string, unknown> {
  id: number;
  guid: string;
  card_name: string | null;
  card_set: string | null;
  card_collector_number: string | null;
  is_foil: boolean | null;
  condition: string | null;
  previous_price: number;
  next_price: number;
  rule_id: string;
  rule_limit: PricingRuleLimit | null;
}
