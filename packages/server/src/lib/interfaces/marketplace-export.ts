import type { MarketplaceKey } from "@magic-vault/shared";

export interface MarketplaceExportListing {
  marketplace: MarketplaceKey;
  scanIds: string[];
  sentPrices: { cardIds: string[]; price: number }[];
}
