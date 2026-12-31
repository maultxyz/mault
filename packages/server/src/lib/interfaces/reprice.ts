import type { CardPriceKey } from "./card-prices";
import type { RepricedPage } from "./price-sync-follow-up";
import type { db, Transaction } from "../../db";
import type { AuditRecorder } from "./audit";
import type {
  CardConditionListingCounts,
  CardConditionPrices,
  CardPriceChangeSource,
  OrgPricing,
  PlayingCard,
  PriceWarningSettings,
  PricingRuleLimit,
  RepriceScope,
  SellPriceConfig,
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
    | "mainFoilTypes"
    | "hasSeveralFoilTypes"
    | "foilOnlyFoilType"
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
  collection_guid?: string | null;
  sell_markup_percent: number | null;
  sell_price_fixed: number | null;
  sell_price_currency: string | null;
  rule_sell_price: number | null;
  rule_sell_currency: string | null;
  rule_sell_rule_id: string | null;
  rule_sell_limit?: string | null;
  rule_priced_at: Date | string | null;
  acquisition_cost: number | null;
  acquisition_currency: string | null;
  org_market: number | string | null;
  current_source_price: number | string | null;
  source_price_7_days_ago: number | string | null;
  source_price_30_days_ago: number | string | null;
  tcg_price: number | string | null;
  tcg_price_foil: number | string | null;
  cm_price_foil?: number | string | null;
  source_prices?: Partial<Record<CardPriceKey, number | null>> | null;
  details: RepriceCardPriceDetails | null;
  is_in_priced_language?: boolean | null;
  has_new_price_rules?: boolean | null;
}

export interface TcgplayerCopyPrices {
  market: number | null;
  low: number | null;
  byCondition: CardConditionPrices | undefined;
  listingCounts: CardConditionListingCounts | undefined;
}

export interface PricingTestCardRow extends Record<string, unknown> {
  scan_id: string;
  collection_guid: string;
  card_name: string | null;
  card_set: string | null;
  card_collector_number: string | null;
  image_url: string | null;
  is_foil: boolean | null;
  condition: string | null;
}

export interface PricingRuleCountRow extends Record<string, unknown> {
  rule_id: string;
  card_count: number;
}

export interface PricingPipelineSettings {
  pricing: OrgPricing;
  config: SellPriceConfig;
}

export interface RepriceRuleUpdate {
  id: number;
  price: number | null;
  currency: string | null;
  ruleId: string | null;
  limit: PricingRuleLimit | null;
}

export interface HeldPrice {
  id: number;
  previousPrice: number;
  nextPrice: number;
  ruleId: string;
  limit: PricingRuleLimit | null;
}

export interface RepriceCardScope extends RepriceScope {
  cardIds?: number[];
}

export interface QueuedRepriceCards {
  cardIds: number[];
  pricing: OrgPricing;
  config: SellPriceConfig;
  keepScanIds: string[];
  runId: string | null;
  pricedAt: Date;
}

export interface RepriceOptions {
  apply: boolean;
  onlyUnpriced: boolean;
  changeSource: CardPriceChangeSource;
  audit: AuditRecorder | null;
  keptScanIds?: Set<string>;
  holdLimits?: PriceWarningSettings | null;
  runId?: string;
  onPageRepriced?: (runner: Transaction | typeof db, page: AutoRepricedPage) => Promise<void>;
}

export interface AutoRepricedPage extends RepricedPage {
  heldCount: number;
}

export interface AutoRepriceProgress {
  earlier: RepricedPage;
  onPageRepriced: (runner: Transaction | typeof db, page: AutoRepricedPage) => Promise<void>;
  onRepriced: (runner: Transaction | typeof db) => Promise<void>;
}

export type RepricePageRunner = <T>(
  work: (runner: Transaction | typeof db, audit: AuditRecorder | null) => Promise<T>,
) => Promise<T>;

export interface RepriceMarginConversion {
  id: number;
  fixedPrice: number | null;
}
