import type { BulkJobQueued } from "./bulk-jobs.interface";
import type { CardMarketplaceListings } from "./marketplaces.interface";
import type { ShareLinkPurpose } from "./monitor-links.interface";
import type { PlayingCardWithDistance } from "./card.interface";
import type { CardCondition, CardmarketCondition, ConditionMultipliers } from "./card-condition.interface";
import type { CardStatsAggregate } from "./collection-cards.interface";
import type { FieldMeta } from "./sort-bins.interface";
import type { PickListEntry } from "./pick-list.interface";
import type { PriceSource } from "./price-source.interface";
import type { PagedList } from "./result.interface";
import type { STORAGE_LOCATION_SORTS } from "../constants/sorters.constant";

export interface StorageLocation {
  guid: string;
  name: string;
  cardCount: number;
  totalValue: number;
  lastUsedAt: Date | null;
  createdAt: Date;
  labelShortUrl?: string | null;
  capacity?: number | null;
  batchSize?: number | null;
  usedSlots?: number;
  isPrivate?: boolean;
}

export type StorageLocationSort = (typeof STORAGE_LOCATION_SORTS)[number];

export interface StorageLocationsSummary {
  cardCount: number;
  totalValue: number;
}

export interface StorageLocationPage extends PagedList<StorageLocation> {
  summary?: StorageLocationsSummary;
}

export interface CardStorageLocation {
  guid: string;
  name: string;
  position: number;
  batchSize?: number | null;
}

export interface StorageSlotParts {
  batch: number;
  cardInBatch: number;
}

export interface BinStackItem {
  startsStorageBatch: boolean;
}

export interface FillLocationCandidate {
  id: number;
  capacity: number | null;
  usedSlots: number;
}

export interface StorageLocationSettingsInput {
  name: string;
  capacity?: number | null;
  batchSize?: number | null;
  isPrivate?: boolean;
}

export interface StorageLocationSeriesInput {
  prefix: string;
  firstNumber: number;
  count: number;
  capacity: number | null;
  batchSize: number | null;
}

export interface StorageLocationBulkUpdateInput {
  locationGuids: string[];
  capacity?: number | null;
  batchSize?: number | null;
}

export interface StorageLocationBulkResult {
  updated: number;
}

export interface StorageLocationSeriesResult {
  created: StorageLocation[];
  skippedNames: string[];
}

export interface StorageLocationCard {
  scanId: string;
  position: number;
  collectionGuid: string;
  collectionName: string;
  card: PlayingCardWithDistance;
  isFoil: boolean;
  foilType: string | null;
  stamp: string | null;
  condition: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  language: string | null;
  lowConfidenceMatch: boolean;
  hasAlternatives: boolean;
  corrected: boolean;
  reviewed: boolean;
  autoReviewed?: boolean;
  marketplaceListings?: CardMarketplaceListings;
  isReadyToList?: boolean;
  acquisitionCost: number | null;
  acquisitionCurrency: string | null;
}

export interface StorageLocationCardReference {
  scanId: string;
  collectionGuid: string;
}

export interface StorageLocationCardPage {
  cards: StorageLocationCard[];
  total: number;
  page: number;
  pageSize: number;
}

export interface StorageLocationCardNeighbor {
  scanId: string;
  collectionGuid: string;
}

export interface StorageLocationCardContext {
  card: StorageLocationCard;
  index: number;
  total: number;
  previous: StorageLocationCardNeighbor | null;
  next: StorageLocationCardNeighbor | null;
}

export interface StoragePickListCard extends StorageLocationSearchResult {
  lineIndex: number;
}

export interface StoragePickList {
  lines: PickListEntry[];
  cards: StoragePickListCard[];
}

export type StoragePickListRow =
  | { kind: "card"; entry: StorageLocationSearchResult; isPicked: boolean }
  | { kind: "missing"; line: PickListEntry; missingCount: number };

export interface StoredStoragePickList {
  decklist: string;
  pickedScanIds: string[];
}

export interface StoredStorageVerify {
  verifiedScanIds: string[];
  notInLocationCardNames: string[];
}

export interface StorageVerifyNameCount {
  name: string;
  count: number;
}

export interface ScanCheckCard {
  scanId: string;
  collectionGuid: string;
  card: { id: string; name: string };
}

export type ScanCheckMatch<T extends ScanCheckCard> =
  | { kind: "unchecked"; card: T }
  | { kind: "already-checked"; card: T };

export interface StorageRemoveCardsResult extends BulkJobQueued {
  removed: number;
}

export interface StorageLocationCardsSummary {
  stats: CardStatsAggregate;
  sortableFields: FieldMeta[];
  filterableFields?: FieldMeta[];
}

export interface StorageLocationExportCard {
  scanId: string;
  position: number;
  collectionName: string;
  gameKey: string | null;
  card: PlayingCardWithDistance;
  isFoil: boolean;
  foilType: string | null;
  stamp: string | null;
  condition: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  language: string | null;
}

export interface StorageLocationSearchResult extends StorageLocationCard {
  locationGuid: string;
  locationName: string;
  locationBatchSize?: number | null;
}

export interface EmptyBinOptions {
  locationGuid?: string;
  collectionGuid?: string;
  storeInClaimedLocation?: boolean;
  moveToCollectionGuid?: string;
}

export interface StorageLocationExportSummary {
  gameKeys: (string | null)[];
  scanIds: string[];
}

export interface StorageShareLink {
  guid: string;
  token: string;
  shortCode: string;
  shortUrl?: string | null;
  isPublic?: boolean;
  expiresAt: string;
}

export interface StorageLabelLink {
  guid: string;
  labelShortUrl: string | null;
}

export interface StorageShareLinkInfo {
  locationGuid: string;
  locationName: string;
  expiresAt: string;
  cardCount: number;
  totalValue: number;
  priceSource: PriceSource;
  conditionMultipliers: ConditionMultipliers;
  showsPrices: boolean;
  showsScans: boolean;
  requiresGuestContact?: boolean;
  requiresGuestAccount?: boolean;
  purpose: ShareLinkPurpose;
}

export type SharedStorageCard = Pick<
  StorageLocationCard,
  "scanId" | "position" | "card" | "isFoil" | "foilType" | "stamp" | "condition" | "cardmarketCondition" | "language"
>;
