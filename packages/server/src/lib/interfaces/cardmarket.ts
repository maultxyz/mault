export type CardmarketPriceGuideMeasure = "avg" | "low" | "trend" | "avg1" | "avg7" | "avg30";

export interface CardmarketPriceGuideEntry
  extends Partial<Record<`${CardmarketPriceGuideMeasure}-${"foil" | "holo"}`, number | null>> {
  idProduct: number;
  avg: number | null;
  low: number | null;
  trend: number | null;
  avg1: number | null;
  avg7: number | null;
  avg30: number | null;
}

export interface CardmarketPriceGuideFile {
  createdAt: string;
  priceGuides: CardmarketPriceGuideEntry[];
}

export interface CardmarketProduct {
  idProduct: number;
  name: string;
  idExpansion: number | null;
  idMetacard: number | null;
}

export interface CardmarketProductsFile {
  createdAt: string;
  products: CardmarketProduct[];
}

export interface CardmarketSyncResult {
  prices: number;
  products: number;
  skippedGames: number;
  failedGames: number;
  changedGameIds: number[];
}
