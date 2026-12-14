import { tradeOfferSourceLabel } from "@/features/trade-offers/lib/trade-offer-source-label";
import { isTradeOfferAwaitingPick, type TradeOffer, type TradeOfferStatus } from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function tradeOfferGuestLabel(offer: TradeOffer, t: TFunction): string {
  if (offer.guestName) return offer.guestName;
  return offer.linkKind === "inPerson" ? t("tradeOffers.inPerson.title") : t("tradeOffers.library.unnamedGuest");
}

export function tradeOfferRowDetails(offer: TradeOffer, t: TFunction): string {
  const offeredCount = offer.offered.reduce((sum, card) => sum + card.quantity, 0);
  return offer.linkKind === "inPerson"
    ? t("tradeOffers.inPerson.rowDetails", { given: offer.wanted.length, received: offeredCount })
    : t("tradeOffers.library.rowDetails", {
        source: tradeOfferSourceLabel(offer, t),
        wanted: offer.wanted.length,
        offered: offeredCount,
      });
}

export function isOpenTradeOffer(offer: TradeOffer): boolean {
  return offer.status === "pending" || isTradeOfferAwaitingPick(offer);
}

export function filterReceivedTradeOffers(
  offers: TradeOffer[],
  search: string,
  status: TradeOfferStatus | null,
): TradeOffer[] {
  const query = search.trim().toLowerCase();
  const matchesSearch = (offer: TradeOffer) =>
    !query ||
    [
      offer.guestName,
      offer.sourceName,
      ...offer.wanted.map((card) => card.name),
      ...offer.offered.map((card) => card.name),
    ].some((text) => text?.toLowerCase().includes(query));
  return offers
    .filter((offer) => (status === null || offer.status === status) && matchesSearch(offer))
    .sort(
      (a, b) =>
        Number(isOpenTradeOffer(b)) - Number(isOpenTradeOffer(a)) || b.createdAt.localeCompare(a.createdAt),
    );
}
