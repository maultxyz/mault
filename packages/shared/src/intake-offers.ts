import { buylistOfferFor, creditOfferFor, isBelowBuylistMinimum, roundCurrency } from "./business";
import type { BuylistConfig, IntakeLot, IntakeLotCard } from "./interfaces/business.interface";

export function intakeCardWithOffer(
  card: IntakeLotCard,
  manualOffer: number | null,
  buylist: BuylistConfig,
): IntakeLotCard {
  return {
    ...card,
    offer: manualOffer ?? buylistOfferFor(card.marketPrice, buylist),
    hasManualOffer: manualOffer !== null,
    belowMinimum: manualOffer === null && isBelowBuylistMinimum(card.marketPrice, buylist),
  };
}

export function intakeLotWithCardChanges<T extends Pick<IntakeLot, "cardCount" | "marketTotal" | "cashOffer" | "creditOffer">>(
  lot: T,
  change: { removedCards?: Pick<IntakeLotCard, "marketPrice" | "offer">[]; offerDelta?: number },
  buylist: BuylistConfig,
): T {
  const removedCards = change.removedCards ?? [];
  const removedMarket = removedCards.reduce((sum, card) => sum + (card.marketPrice ?? 0), 0);
  const removedOffers = removedCards.reduce((sum, card) => sum + (card.offer ?? 0), 0);
  const cashOffer =
    lot.cashOffer === null
      ? null
      : Math.max(0, roundCurrency(lot.cashOffer + (change.offerDelta ?? 0) - removedOffers));
  return {
    ...lot,
    cardCount: Math.max(0, lot.cardCount - removedCards.length),
    marketTotal: lot.marketTotal === null ? null : Math.max(0, roundCurrency(lot.marketTotal - removedMarket)),
    cashOffer,
    creditOffer: lot.creditOffer === null || cashOffer === null ? lot.creditOffer : creditOfferFor(cashOffer, buylist),
  };
}
