import type { TradeOffer } from "@magic-vault/shared";

export function tradeOfferCounterView(offer: TradeOffer): TradeOffer | null {
  const { counter } = offer;
  if (!counter) return null;
  return {
    ...offer,
    wanted: counter.wanted,
    offered: counter.offered,
    wantedPrices: counter.wantedPrices,
    wantedPlacements: counter.wantedPlacements,
    offeredPrices: counter.offeredPrices,
    offeredCash: counter.offeredCash,
    givenCash: counter.givenCash,
    wantedValue: counter.wantedValue,
    offeredValue: counter.offeredValue,
  };
}
