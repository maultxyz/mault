import type { MarketplaceKey, ScannedCard } from "@magic-vault/shared";
import type { MarketplaceListingPrices, MarketplacePriceUpdater } from "./interfaces/marketplace-price-updates";
import { planManapoolListings } from "./manapool/listings";
import { updateManapoolPrices } from "./manapool/price-update";

function manapoolListingPrices(cards: ScannedCard[], sellPrices: ReadonlyMap<string, number | null>): Map<string, number> {
  const plan = planManapoolListings(
    cards.map((card) => ({ scanId: card.scanId, card, price: sellPrices.get(card.scanId) ?? null })),
  );
  return new Map(
    plan.listings.flatMap((listing) => listing.cardIds.map((cardId) => [cardId, listing.priceCents / 100] as const)),
  );
}

function copyListingPrices(cards: ScannedCard[], sellPrices: ReadonlyMap<string, number | null>): Map<string, number> {
  return new Map(
    cards.flatMap((card) => {
      const price = sellPrices.get(card.scanId);
      return price == null ? [] : [[card.scanId, price] as const];
    }),
  );
}

export const MARKETPLACE_LISTING_PRICES: Record<MarketplaceKey, MarketplaceListingPrices> = {
  tcgplayer: copyListingPrices,
  manapool: manapoolListingPrices,
};

export const MARKETPLACE_PRICE_UPDATERS: Partial<Record<MarketplaceKey, MarketplacePriceUpdater>> = {
  manapool: updateManapoolPrices,
};
