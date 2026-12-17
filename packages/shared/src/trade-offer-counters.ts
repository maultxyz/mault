import type {
  OutgoingTradeOffer,
  TradeOffer,
  TradeOfferAcceptChoice,
  TradeOfferAcceptMode,
  TradeOfferCounterAnswer,
  TradeOfferCounterCreationFlags,
  TradeOfferCounterGivenCard,
  TradeOfferCounterReceivedCard,
  TradeOfferCounterRequestInput,
} from "./interfaces/trade-offers.interface";
import type { TradeOfferCounterRequest } from "./schemas/trade-offers.schema";
import { parseTradeOfferCashInput } from "./trade-offer-cash";

export function canCounterTradeOffer(offer: Pick<TradeOffer, "status" | "isFromAccount" | "linkKind" | "counter">): boolean {
  return offer.status === "pending" && offer.isFromAccount === true && offer.linkKind !== "inPerson" && !offer.counter;
}

export function canCreateTradeOfferCounters({
  tradeCounterOffers,
  mobileShopTools,
  isPhone,
}: TradeOfferCounterCreationFlags): boolean {
  return tradeCounterOffers && (!isPhone || mobileShopTools);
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

export function tradeOfferCounterGivenCards(
  offer: Pick<TradeOffer, "wanted">,
  foilLabel: string,
): TradeOfferCounterGivenCard[] {
  return offer.wanted.map((card) => ({
    scanId: card.scanId,
    name: card.name,
    subtitle: [
      card.setName || card.setCode.toUpperCase(),
      card.collectorNumber ? `#${card.collectorNumber}` : null,
      card.isFoil ? foilLabel : null,
    ]
      .filter(Boolean)
      .join(" · "),
    imageUrl: card.imageUrl,
  }));
}

export function tradeOfferCounterReceivedCards(offer: Pick<TradeOffer, "offered">): TradeOfferCounterReceivedCard[] {
  return offer.offered.map((card) => ({
    option: {
      gameKey: card.gameKey,
      lang: card.lang,
      cardId: card.cardId,
      name: card.name,
      setCode: card.setCode,
      setName: card.setName,
      collectorNumber: card.collectorNumber,
      imageUrl: card.imageUrl,
    },
    quantity: card.quantity,
    condition: card.condition,
    isFoil: card.isFoil,
  }));
}

export function tradeOfferCounterRemovesWantedCardsWhenPicked(
  acceptMode: TradeOfferAcceptMode,
  acceptChoice: TradeOfferAcceptChoice,
): boolean {
  return acceptMode === "pickList" || (acceptMode === "askForPick" && acceptChoice === "pick");
}

export function buildTradeOfferCounterRequest({
  quote,
  cash,
  cashDirection,
  note,
  removeWantedCardsWhenPicked,
  pickName,
}: TradeOfferCounterRequestInput): TradeOfferCounterRequest {
  const cashAmount = parseTradeOfferCashInput(cash);
  return {
    ...quote,
    ...(cashAmount != null && cashDirection === "received" ? { offeredCashAmount: cashAmount } : {}),
    ...(cashAmount != null && cashDirection === "given" ? { givenCashAmount: cashAmount } : {}),
    ...(note ? { note } : {}),
    removeWantedCardsWhenPicked,
    pickName,
  };
}
