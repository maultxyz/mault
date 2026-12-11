import type {
  MARKETPLACES,
  MARKETPLACE_LISTING_STATES,
  MARKETPLACE_PRICE_UPDATE_ERROR_CODES,
} from "../constants/marketplaces.constant";

export type Marketplace = (typeof MARKETPLACES)[number];

export type MarketplaceKey = Marketplace["key"];

export type MarketplaceListedTag = Marketplace["listedTag"];

export type MarketplaceListingState = (typeof MARKETPLACE_LISTING_STATES)[number];

export type CardMarketplaceListings = Partial<Record<MarketplaceKey, string>>;

export type CardMarketplaceSentPrices = Partial<Record<MarketplaceKey, number>>;

export type MarketplacePriceUpdateErrorCode = (typeof MARKETPLACE_PRICE_UPDATE_ERROR_CODES)[number];

export interface MarketplacePriceUpdateOutcome {
  marketplace: MarketplaceKey;
  updatedCopyCount: number;
  errorCode: MarketplacePriceUpdateErrorCode | null;
}

export interface MarketplacePriceUpdateResult {
  outcomes: MarketplacePriceUpdateOutcome[];
}

export interface MarketplacePriceUpdateNotice {
  key: string;
  marketplace?: MarketplaceKey;
  count?: number;
}

export interface MarketplacePriceUpdateSummary {
  tone: "success" | "neutral" | "error";
  notices: MarketplacePriceUpdateNotice[];
}

export interface MarketplaceListingFilter {
  marketplace: MarketplaceKey;
  state: MarketplaceListingState;
}

export interface CardMarketplaceListing {
  marketplace: Marketplace;
  listedAt: string;
}
