import type { MarketplaceKey } from "./marketplaces.interface";

export interface MarketplacePricingSettings {
  adjustPercent: number;
  sendsAfterReprice: boolean;
}

export type MarketplacePricing = Record<MarketplaceKey, MarketplacePricingSettings>;
