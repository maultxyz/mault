import type { OrgPricing, PriceWarningSettings } from "@magic-vault/shared";

export interface PriceWatchCheck {
  orgId: string;
  pricing: OrgPricing;
  settings: PriceWarningSettings;
}

export interface PriceWatchPageRow extends Record<string, unknown> {
  last_id: number | null;
  card_count: number;
  new_warning_count: number;
}

export interface PriceWarningRow extends Record<string, unknown> {
  scan_id: string;
  collection_guid: string;
  card_name: string | null;
  card_set: string | null;
  card_collector_number: string | null;
  is_foil: boolean;
  condition: string | null;
  reviewed_price: number | null;
  current_price: number | null;
  reviewed_sell_price: number | null;
  has_fixed_sell_price: boolean;
  currency: string;
  warned_at: string;
}
