export interface FoilLightingCalibrationRow {
  deviceName: string | null;
  printedFoilMarker: string | null;
  isReviewedOrCorrected: boolean;
  isFoil: boolean;
  foilScore: number;
}

export interface FoilLightingScoreSpread {
  count: number;
  low: number | null;
  median: number | null;
  high: number | null;
}

export interface FoilLightingCalibrationSorterReport {
  deviceName: string;
  foils: FoilLightingScoreSpread;
  plainCards: FoilLightingScoreSpread;
  unlabelled: number;
  foilsMissedByCurrentThreshold: number;
  plainCardsMarkedFoilByCurrentThreshold: number;
  suggestedFoilThreshold: number | null;
  suggestedPlainThreshold: number | null;
}
