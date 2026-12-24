export interface BinFillLevel {
  binNumber: number;
  count: number;
  capacity: number | null;
  percent: number;
}

export type BinLevelStatus = "normal" | "warning" | "full";

export interface BinLevelSummary {
  totalCards: number;
  fullest: BinFillLevel | null;
  needsEmptying: number;
}
