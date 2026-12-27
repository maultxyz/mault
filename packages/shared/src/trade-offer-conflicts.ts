import type { TradeOffer } from "./interfaces/trade-offers.interface";

export function currentlyWantedScanIds(offer: Pick<TradeOffer, "wanted" | "counter">): string[] {
  return (offer.counter?.wanted ?? offer.wanted).map((card) => card.scanId);
}

export function tradeOffersWantingSameCards(offer: TradeOffer, offers: readonly TradeOffer[]): TradeOffer[] {
  const wantedScanIds = new Set(currentlyWantedScanIds(offer));
  return offers.filter(
    (candidate) =>
      candidate.guid !== offer.guid &&
      candidate.status === "pending" &&
      currentlyWantedScanIds(candidate).some((scanId) => wantedScanIds.has(scanId)),
  );
}

export function isTradeOfferUnavailable(offer: Pick<TradeOffer, "status" | "unavailableWantedScanIds">): boolean {
  return offer.status === "pending" && (offer.unavailableWantedScanIds?.length ?? 0) > 0;
}

export function unavailableTradeOffers(offers: readonly TradeOffer[]): TradeOffer[] {
  return offers.filter(isTradeOfferUnavailable);
}

export function tradeOffersBlockedByAcceptedOffer(
  acceptedOfferGuid: string,
  offers: readonly TradeOffer[],
): TradeOffer[] {
  const acceptedOffer = offers.find((offer) => offer.guid === acceptedOfferGuid);
  return acceptedOffer ? unavailableTradeOffers(tradeOffersWantingSameCards(acceptedOffer, offers)) : [];
}
