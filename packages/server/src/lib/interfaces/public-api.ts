import type { CardPriceDetails } from "./card-prices";
import type { ApiCollection, ApiScannedCard } from "@magic-vault/shared";
import type { TcgtrackingTokenPairing } from "./token-pairings";

export interface PublicApiCardCursor {
  t?: string;
  i: number;
}

export interface PublicApiCardFilters {
  since: string | null;
  cursor: PublicApiCardCursor | null;
  limit: number;
  collectionGuid: string | null;
  inStorage: boolean | null;
  cardIds: string[] | null;
  name: string | null;
  set: string | null;
  collectorNumber: string | null;
  foil: boolean | null;
}

export interface PublicApiCursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface PublicApiChangePage<T> extends PublicApiCursorPage<T> {
  nextSince: string;
}

export interface PublicApiLocationCursor {
  p: number;
  i: number;
}

export interface PublicApiLocationCardFilters {
  cursor: PublicApiLocationCursor | null;
  limit: number;
}

export interface RateLimitWindow {
  startedAt: number;
  count: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

export interface PublicApiCardRow {
  id: number;
  scan_id: string;
  card_id: string;
  is_foil: boolean;
  condition: string;
  cardmarket_condition: string | null;
  foil_type: string | null;
  stamp: string | null;
  needs_review: boolean;
  is_reviewed: boolean;
  name: string;
  set_code: string;
  set_name: string;
  collector_number: string;
  rarity: string;
  tcgplayer_product_id: string | null;
  token_pairing?: TcgtrackingTokenPairing | null;
  is_in_priced_language?: boolean | null;
  price_usd: number | string | null;
  price_usd_foil: number | string | null;
  price_eur: number | string | null;
  price_eur_foil: number | string | null;
  stored_price_details: CardPriceDetails | null;
  saved_price_details: CardPriceDetails;
  collection_guid: string;
  collection_name: string;
  lang: string;
  game: string | null;
  location_guid: string | null;
  location_name: string | null;
  location_position: number | null;
  scanned_at: string;
  created_at: string;
  updated_at: string;
  cursor_ts: string;
}

export interface PublicApiCollectionRow {
  guid: string;
  name: string;
  game: string | null;
  lang: string;
  card_count: number;
}

export interface PublicApiLocationRow {
  guid: string;
  name: string;
  card_count: number;
  created_at: string;
}

export type PublicApiCardWriteResult =
  | { status: "ok"; card: ApiScannedCard }
  | { status: "card_not_found" }
  | { status: "location_not_found" };

export interface PublicApiNewCollection {
  name: string;
  gameId: number;
  gameKey: string;
  lang: string;
  matchAllLanguages: boolean;
  matchLanguages: string[];
}

export type PublicApiCollectionCreateResult =
  | { status: "ok"; collection: ApiCollection }
  | { status: "name_taken" }
  | { status: "limit_reached"; message: string };

export interface PublicApiDeletedCard {
  imageKey: string | null;
  backImageKey: string | null;
  collectionGuid: string;
}

export interface MarketplaceProducts {
  cardmarketProductId: number | null;
  cardkingdomProductId: number | null;
  cardKingdomUrl: string | null;
}

export interface RateLimiterConfig {
  requests: number;
  windowMs: number;
  maxEntries: number;
}

export interface TtlCacheConfig {
  name: string;
  hasSecretKeys?: boolean;
  ttlMs: number;
  maxEntries: number;
}

export interface TtlCache<V> {
  get(key: string): V | undefined;
  set(key: string, value: V): void;
  deleteWhere(shouldDelete: (key: string) => boolean): void;
}
