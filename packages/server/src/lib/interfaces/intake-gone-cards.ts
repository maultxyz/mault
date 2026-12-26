import type { IntakeGoneCardReason } from "@magic-vault/shared";

export interface IntakeGoneCardQueryRow {
  key: string;
  reason: IntakeGoneCardReason;
  gone_at: Date | string | null;
  card_id: string;
  game_key: string | null;
  card_name: string | null;
  set_code: string | null;
  collector_number: string | null;
  is_foil: boolean;
  condition: string;
  language: string | null;
  image_url: string | null;
  acquisition_cost: number | string | null;
  cost_currency: string | null;
  sale_price: number | string | null;
  sale_currency: string | null;
  sold_through: string | null;
  order_id: number | null;
  order_guid: string | null;
}

export interface IntakeGoneCardAccess {
  canViewCosts: boolean;
  canViewSales: boolean;
}
