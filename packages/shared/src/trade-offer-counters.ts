import type { OutgoingTradeOffer, TradeOffer, TradeOfferCounterAnswer } from "./interfaces/trade-offers.interface";

export function canCounterTradeOffer(offer: Pick<TradeOffer, "status" | "isFromAccount" | "linkKind" | "counter">): boolean {
  return offer.status === "pending" && offer.isFromAccount === true && offer.linkKind !== "inPerson" && !offer.counter;
}

export function isTradeOfferCountered(offer: Pick<TradeOffer | OutgoingTradeOffer, "status" | "counter">): boolean {
  return offer.status === "pending" && !!offer.counter;
}

export function outgoingTradeOfferCounterAnswerPath(guid: string, answer: TradeOfferCounterAnswer): string {
  return `/api/trade-offers/outgoing/${encodeURIComponent(guid)}/${answer}-counter`;
}

export function tradeOfferCounterPath(guid: string): string {
  return `/api/trade-offers/${encodeURIComponent(guid)}/counter`;
}
