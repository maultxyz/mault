import type { MARKETPLACES, MARKETPLACE_LISTING_STATES } from "../constants/marketplaces.constant";

export type Marketplace = (typeof MARKETPLACES)[number];

export type MarketplaceKey = Marketplace["key"];

export type MarketplaceListedTag = Marketplace["listedTag"];

export type MarketplaceListingState = (typeof MARKETPLACE_LISTING_STATES)[number];

export type CardMarketplaceListings = Partial<Record<MarketplaceKey, string>>;

export interface MarketplaceListingFilter {
  marketplace: MarketplaceKey;
  state: MarketplaceListingState;
}

export interface CardMarketplaceListing {
  marketplace: Marketplace;
  listedAt: string;
}
