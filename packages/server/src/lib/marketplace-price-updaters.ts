import { exportEntryKey, groupExportCards, type MarketplaceKey, type ScannedCard } from "@magic-vault/shared";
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

function highestCopyListingPrices(cards: ScannedCard[], sellPrices: ReadonlyMap<string, number | null>): Map<string, number> {
  const entries = groupExportCards(cards, "card-foil", false);
  const highestByKey = new Map<string, number>();
  cards.forEach((card, index) => {
    const price = sellPrices.get(card.scanId);
    if (price == null) return;
    const key = exportEntryKey(entries[index]);
    highestByKey.set(key, Math.max(highestByKey.get(key) ?? price, price));
  });
  return new Map(
    cards.flatMap((card, index) => {
      const price = highestByKey.get(exportEntryKey(entries[index]));
      return price == null ? [] : [[card.scanId, price] as const];
    }),
  );
}

export const MARKETPLACE_LISTING_PRICES: Record<MarketplaceKey, MarketplaceListingPrices> = {
  tcgplayer: highestCopyListingPrices,
  manapool: manapoolListingPrices,
  cardmarket: highestCopyListingPrices,
};

export const MARKETPLACE_PRICE_UPDATERS: Partial<Record<MarketplaceKey, MarketplacePriceUpdater>> = {
  manapool: updateManapoolPrices,
};
