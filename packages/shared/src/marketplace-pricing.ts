import { DEFAULT_MARKETPLACE_PRICING, MARKETPLACE_LISTING_PRICE_MIN } from "./constants/marketplace-pricing.constant";
import type { MarketplacePricing } from "./interfaces/marketplace-pricing.interface";
import { marketplacePricingSettingsSchema } from "./schemas/marketplace-pricing.schema";

export function toMarketplacePricing(
  value: unknown,
  fallback: MarketplacePricing = DEFAULT_MARKETPLACE_PRICING,
): MarketplacePricing {
  const input = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const settingsOf = (key: keyof MarketplacePricing) => {
    const parsed = marketplacePricingSettingsSchema.safeParse(input[key]);
    return parsed.success ? parsed.data : fallback[key];
  };
  return {
    tcgplayer: settingsOf("tcgplayer"),
    manapool: settingsOf("manapool"),
    cardmarket: settingsOf("cardmarket"),
  };
}

export function marketplaceListingPrice(sellPrice: number, adjustPercent: number): number {
  if (adjustPercent === 0) return sellPrice;
  const adjusted = Math.round(Number((sellPrice * (100 + adjustPercent)).toFixed(6))) / 100;
  return Math.max(adjusted, MARKETPLACE_LISTING_PRICE_MIN);
}
