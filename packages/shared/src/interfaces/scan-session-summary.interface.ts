export type ScanSaveState =
  | "saving"
  | "saved"
  | "queued"
  | "failed"
  | "notSaved"
  | "removed"
  | "inPile";

export interface ScanSessionSummaryEntry {
  isMatched: boolean;
  saveState: ScanSaveState;
}

export interface ScanSessionSummary {
  count: number;
  value: number | null;
}
