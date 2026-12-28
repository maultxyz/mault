export interface PriceWarningSettings {
  isEnabled: boolean;
  percent: number | null;
  amount: number | null;
  minPrice: number;
  holdsLargeChanges: boolean;
}

export interface PriceWarningSummary {
  count: number;
  latestWarnedAt: string | null;
}

export interface PriceWarning {
  scanId: string;
  collectionGuid: string;
  cardName: string;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  condition: string | null;
  previousPrice: number | null;
  nextPrice: number | null;
  previousSellPrice: number | null;
  sellPrice: number | null;
  hasFixedSellPrice: boolean;
  currency: string;
  warnedAt: string;
}

export interface PriceWarningPage {
  entries: PriceWarning[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReviewedPriceWarnings {
  reviewedCount: number;
}
