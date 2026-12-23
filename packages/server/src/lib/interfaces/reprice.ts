import type { db, Transaction } from "../../db";
import type { AuditRecorder } from "./audit";
import type {
  CardConditionListingCounts,
  CardConditionPrices,
  CardPriceChangeSource,
  PlayingCard,
} from "@magic-vault/shared";

export type RepriceCardPriceDetails = Partial<
  Pick<
    PlayingCard,
    | "priceRange"
    | "priceRangeFoil"
    | "cardmarketPrice"
    | "cardmarketPriceFoil"
    | "priceByCondition"
    | "priceFoilByCondition"
    | "listingCountByCondition"
    | "listingCountFoilByCondition"
    | "finishPrices"
    | "stampPrices"
  >
>;

export interface RepriceCardRow extends Record<string, unknown> {
  id: number;
  guid: string;
  game_key: string;
  card_name: string | null;
  card_set: string | null;
  card_rarity: string | null;
  card_collector_number: string | null;
  is_foil: boolean | null;
  foil_type?: string | null;
  stamp?: string | null;
  condition: string | null;
  copy_language?: string | null;
  sell_markup_percent: number | null;
  sell_price_fixed: number | null;
  sell_price_currency: string | null;
  rule_sell_price: number | null;
  rule_sell_currency: string | null;
  rule_sell_rule_id: string | null;
  rule_priced_at: Date | string | null;
  acquisition_cost: number | null;
  acquisition_currency: string | null;
  org_market: number | string | null;
  current_source_price: number | string | null;
  source_price_7_days_ago: number | string | null;
  source_price_30_days_ago: number | string | null;
  tcg_price: number | string | null;
  tcg_price_foil: number | string | null;
  ck_price: number | string | null;
  ck_price_foil: number | string | null;
  details: RepriceCardPriceDetails | null;
}

export interface TcgplayerCopyPrices {
  market: number | null;
  low: number | null;
  byCondition: CardConditionPrices | undefined;
  listingCounts: CardConditionListingCounts | undefined;
}

export interface RepriceRuleUpdate {
  id: number;
  price: number | null;
  currency: string | null;
  ruleId: string | null;
}

export interface RepriceOptions {
  apply: boolean;
  onlyUnpriced: boolean;
  changeSource: CardPriceChangeSource;
  audit: AuditRecorder | null;
  keptScanIds?: Set<string>;
  runId?: string;
}

export type RepricePageRunner = <T>(
  work: (runner: Transaction | typeof db, audit: AuditRecorder | null) => Promise<T>,
) => Promise<T>;

export interface RepriceMarginConversion {
  id: number;
  fixedPrice: number | null;
}
