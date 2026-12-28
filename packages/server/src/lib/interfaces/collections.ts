import type {
  CardPriceSortCurrency,
  FieldMeta,
  GroupedScannedCard,
  OrgPricing,
  PlayingCardWithDistance,
} from "@magic-vault/shared";
import type { StoredCardPrices } from "./card-prices";
import type { SQL } from "drizzle-orm";
import type { Transaction } from "../../db";
import type { CatalogJoinScope } from "./saved-cards";
import type {
  StoredBackScanImageRow,
  StoredScanImageRow,
} from "./scan-images";

export interface BinCountRow {
  bin_number: number;
  count: number;
  storage_batch_starts: number[] | null;
}

export interface CardStatsSource {
  scope: CatalogJoinScope;
  joins: SQL;
  where: SQL;
}

export interface CardSortScope {
  fieldDefinitions: FieldMeta[];
  pricing: OrgPricing | null;
}

export type ParsedCardSort =
  | { kind: "field"; meta: FieldMeta; dir: "asc" | "desc" }
  | { kind: "price"; currency: CardPriceSortCurrency; pricing: OrgPricing; dir: "asc" | "desc" }
  | { kind: "priceChange"; pricing: OrgPricing; dir: "asc" | "desc" }
  | { kind: "priceChangeAmount"; pricing: OrgPricing; dir: "asc" | "desc" }
  | { kind: "duplicates"; dir: "asc" | "desc" };

export interface DuplicatesOrderColumns {
  copies: SQL;
  cardName: SQL;
  duplicateKey: SQL;
  scannedAt: SQL;
  id: SQL;
}

export interface CardsCollection extends CardSortScope {
  id: number;
  name: string;
  gameKey: string | null;
  gameName: string | null;
  lang: string;
  pricing: OrgPricing;
}

export interface BinFill {
  height: number | null;
  card_thickness: number | null;
  count: number;
}

export interface BinFillSqlInput {
  orgId: string;
  gameId: SQL;
  collectionId: SQL;
  binNumber: number;
  deviceGuid: string | undefined;
}

export interface BinLimitStatus {
  binNumber: number;
  capacity: number;
  count: number;
}

export interface CollectionCardRow {
  guid: string;
  card: unknown;
  scanned_at_ms: number;
  bin_number: number | null;
  is_bin_emptied: boolean;
  is_foil: boolean;
  foil_type: string | null;
  stamp: string | null;
  condition: string;
  cardmarket_condition: string | null;
  language: string | null;
  is_downloaded: boolean;
  marketplace_listings: unknown;
  is_ready_to_list: boolean;
  alternative_matches: unknown;
  alternative_match_count?: number | string | null;
  stored_prices?: StoredCardPrices | null;
  is_corrected: boolean;
  low_confidence_match: boolean;
  route_reason: unknown;
  is_reviewed: boolean;
  is_auto_reviewed: boolean;
  location_guid?: string | null;
  location_name?: string | null;
  location_position?: number | null;
  location_batch_size?: number | null;
}

export interface CardsPageTotals {
  total_entries: number;
  total_cards: number;
}

export interface CardsPageEntryRow extends CollectionCardRow {
  scan_ids: string[];
  quantity: number;
  stored_count: number;
}

export interface CardsPageRow extends CardsPageEntryRow, CardsPageTotals {}

export interface CardsPageRows {
  rows: CardsPageEntryRow[];
  totals: CardsPageTotals | undefined;
}

export interface UnhydratedCardsPageOptions {
  ungroupedTotalsAreLoadedSeparately?: boolean;
  countsAlternativeMatches?: boolean;
}

export interface GroupedCardRankingRow {
  row_id: number;
  is_stored: boolean;
  entry_rank: number;
}

export interface GroupedCardRanking {
  memberRowIds: Int32Array;
  entryMemberOffsets: Int32Array;
  entryStoredCounts: Int32Array;
}

export type CachedGroupedCardRanking =
  | { isTooLargeToCache: true }
  | { isTooLargeToCache: false; ranking: GroupedCardRanking };

export interface GroupedCardRankingPageEntry {
  representativeRowId: number;
  memberRowIds: number[];
  storedCount: number;
}

export interface GroupedCardRankingPage {
  entries: GroupedCardRankingPageEntry[];
  totalEntries: number;
  totalCards: number;
}

export interface GroupedCardRepresentativeRow extends CollectionCardRow {
  row_id: number;
}

export interface GroupedCardMemberRow {
  row_id: number;
  guid: string;
}

export interface CollectionCardsPageEntries {
  items: GroupedScannedCard[];
  totalEntries: number;
  totalCards: number;
  storedPrices?: Map<string, StoredCardPrices>;
}

export type TransactionRunner = <T>(fn: (tx: Transaction) => Promise<T>) => Promise<T>;

export interface NotifyCardScannedParams {
  orgId: string;
  collectionGuid: string;
  isNewSession: boolean;
  card: PlayingCardWithDistance;
  isFoil?: boolean;
  foilType?: string;
  collectionName: string | undefined;
  gameName: string | undefined;
  gameId: number | null;
  capturedImageUrl?: string;
}

export interface InlineUnmatchedCardsWindow {
  firstScanId: string | undefined;
  lastScanId: string | undefined;
  isFirstPage: boolean;
  isLastPage: boolean;
}

export interface InlineUnmatchedCardRow
  extends StoredScanImageRow,
    StoredBackScanImageRow {
  guid: string;
  scanned_at_ms: number;
  binNumber: number | null;
  diagnostics: unknown;
  total_in_page: number;
  position: number;
}

export type CollectionCardIdsResult =
  | { success: true; data: string[] }
  | { success: false; message: string };

export interface LoadAllCardsOptions {
  includesAlternativeMatches?: boolean;
}
