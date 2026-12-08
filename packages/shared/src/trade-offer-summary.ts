import { PRICE_SOURCE_FIELDS } from "./constants/price-source.constant";
import type { OpenTradeOffersSummary, TradeOffer } from "./interfaces/trade-offers.interface";
import { isTradeOfferBeingPicked } from "./trade-offer-pick-list";

export function summarizeOpenTradeOffers(
  offers: Pick<TradeOffer, "status" | "remainingPickScanIds" | "offeredValue" | "priceSource">[],
): OpenTradeOffersSummary {
  const openOffers = offers.filter((offer) => offer.status === "pending" || isTradeOfferBeingPicked(offer));
  const valueByCurrency = new Map<string, number>();
  for (const offer of openOffers) {
    const currency = PRICE_SOURCE_FIELDS[offer.priceSource].currency;
    valueByCurrency.set(currency, (valueByCurrency.get(currency) ?? 0) + offer.offeredValue);
  }
  return {
    openCount: openOffers.length,
    pickingCount: openOffers.filter(isTradeOfferBeingPicked).length,
    offeredValues: [...valueByCurrency].map(([currency, value]) => ({ currency, value })),
  };
}
