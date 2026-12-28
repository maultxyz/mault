import type { MarketplacePricing } from "../interfaces/marketplace-pricing.interface";

export const MARKETPLACE_ADJUST_PERCENT_MIN = -50;
export const MARKETPLACE_ADJUST_PERCENT_MAX = 100;
export const MARKETPLACE_LISTING_PRICE_MIN = 0.01;

export const DEFAULT_MARKETPLACE_PRICING: MarketplacePricing = {
  tcgplayer: { adjustPercent: 0, sendsAfterReprice: false },
  manapool: { adjustPercent: 0, sendsAfterReprice: false },
  cardmarket: { adjustPercent: 0, sendsAfterReprice: false },
};
