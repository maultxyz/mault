export interface SharedStorageRoom {
  binNumbers: number[];
  room: number | null;
}

export interface BinStack {
  cardCount: number;
  storageBatchStarts: readonly number[];
}

export interface BinFillLevel {
  binNumber: number;
  count: number;
  capacity: number | null;
  percent: number;
  sharedStorage?: SharedStorageRoom | null;
}

export type BinLevelStatus = "normal" | "warning" | "full";

export interface BinLevelSummary {
  totalCards: number;
  fullest: BinFillLevel | null;
  needsEmptying: number;
}
