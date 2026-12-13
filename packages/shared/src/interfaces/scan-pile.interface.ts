import type { ScannedCard } from "./scanner.interface";

export type ScanPileCard = Pick<
  ScannedCard,
  | "scanId"
  | "card"
  | "scannedAt"
  | "capturedImageUrl"
  | "capturedBackImageUrl"
  | "alternativeMatches"
  | "isFoil"
  | "foilType"
  | "stamp"
  | "condition"
  | "lowConfidenceMatch"
  | "vectorizedOn"
  | "diagnostics"
> & {
  gameKey: string;
  lang: string;
};

export interface ScanPileScope {
  gameKey: string;
  lang: string;
}

export interface ScanPileLanguageGroup {
  gameKey: string;
  lang: string;
  cards: ScanPileCard[];
}

export type ScanPileFilingOutcome =
  | { kind: "filed" }
  | { kind: "stopped"; reason: ScanPileFilingStopReason };

export type ScanPileFilingStopReason =
  | "scanLimit"
  | "locked"
  | "storageUnavailable"
  | "collectionUnavailable"
  | "failed";

export interface ScanPileFilingResult {
  filedScanIds: string[];
  stopReason: ScanPileFilingStopReason | null;
}

export interface FileScanPileOptions {
  cards: readonly ScanPileCard[];
  fileCard: (card: ScanPileCard) => Promise<ScanPileFilingOutcome>;
  onCardFiled: (card: ScanPileCard) => void;
}
