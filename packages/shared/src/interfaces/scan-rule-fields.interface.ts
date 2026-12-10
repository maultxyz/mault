export interface CollectionCopyCounts {
  printing: number;
  name: number;
}

export interface CollectionCopyCountsResponse {
  printings: [string, number][];
  names: [string, number][];
}

export interface ScanRuleState {
  isFoil?: boolean;
  foilType?: string | null;
  stamp?: string | null;
  collectionCopies?: CollectionCopyCounts | null;
}

export interface CardLanguageRuleFieldOptions {
  gameLanguages?: readonly string[];
  label?: string;
  unavailableReason?: string;
}

export interface ScanRuleFieldLabels {
  foil: string;
  foilType: string;
  matchPercent: string;
  marketValueUsd: string;
  marketValueEur: string;
  collectorNumber: string;
  foilOption: string;
  nonFoilOption: string;
  game?: string;
  stamp?: string;
  language?: string;
  collectionPrintingCopies?: string;
  collectionNameCopies?: string;
}
