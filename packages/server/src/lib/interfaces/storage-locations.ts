export interface StorageLocationRow {
  guid: string;
  name: string;
  created_at: Date | string;
  last_used_at: Date | string | null;
  card_count: number;
  total_value: number;
  label_short_code: string | null;
  capacity: number | null;
  batch_size: number | null;
  is_private: boolean;
  used_slots: number;
}

export interface StorageLocationSortRow {
  guid: string;
  name: string;
  capacity: number | null;
  last_used_at: Date | string | null;
  used_slots: number;
}

export interface FillLocationSqlRow {
  id: number;
  guid: string;
  name: string;
  capacity: number | null;
  batch_size: number | null;
  used_slots: number;
}

export interface FillLocationRow {
  id: number;
  guid: string;
  name: string;
  capacity: number | null;
  batchSize: number | null;
  usedSlots: number;
}

export type MoveCardsToLocationInput = {
  orgId: string;
  locationId: number;
} & ({ scanIds: string[] } | { collectionCardIds: number[] });

export interface BinStackRow {
  kind: "card" | "unmatched";
  id: number | string;
  starts_storage_batch: boolean;
}

export interface BinStackLocationRow {
  batch_size: number | null;
  used_slots: number | string;
}

export interface AssignBinToLocationInput {
  binNumber: number;
  collectionId: number;
  locationId: number;
}

export interface MoveCollectionToLocationInput {
  collectionId: number;
  locationId: number;
}

export interface StoredCardIdsPage {
  rowIds: number[];
  total: number;
  page: number;
}

export interface StoredCardNavigationRow {
  index: number;
  total: number;
  prev_scan_id: string | null;
  prev_collection_guid: string | null;
  next_scan_id: string | null;
  next_collection_guid: string | null;
}

export interface StorageLocationSizes {
  capacity: number | null | undefined;
  batchSize: number | null | undefined;
}

export interface FillClaimBin {
  id: number;
  binNumber: number;
  claimedStorageLocationId: number | null;
  canClaim: boolean;
  cardCount?: number;
}

export interface BinCardCountRow {
  bin_number: number;
  card_count: number;
}
