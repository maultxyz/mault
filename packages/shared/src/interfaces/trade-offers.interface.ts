import type { MyCardReservation } from "./card-reservations.interface";
import type {
  IN_PERSON_TRADE_CASH_DIRECTIONS,
  TRADE_OFFER_CARD_SORTS,
  TRADE_OFFER_LINK_KINDS,
  TRADE_OFFER_STATUSES,
  TRADES_INBOX_KINDS,
  TRADES_INBOX_STATES,
} from "../constants/trade-offers.constant";
import type { CardCondition } from "./card-condition.interface";
import type { PriceSource } from "./price-source.interface";
import type { FulfilmentOrderStatus } from "./business.interface";
import type { TradeOfferQuoteRequest } from "../schemas/trade-offers.schema";

export type TradeOfferStatus = (typeof TRADE_OFFER_STATUSES)[number];

export type TradeOfferLinkKind = (typeof TRADE_OFFER_LINK_KINDS)[number];

export type InPersonTradeCashDirection = (typeof IN_PERSON_TRADE_CASH_DIRECTIONS)[number];

export interface InPersonTradeCash {
  amount: number;
  direction: InPersonTradeCashDirection;
}

export interface CreatedInPersonTrade {
  guid: string;
}

export interface TradeOfferWantedCard {
  scanId: string;
  gameKey: string | null;
  name: string;
  setCode: string;
  setName: string;
  collectorNumber: string;
  imageUrl: string | null;
  condition: CardCondition;
  isFoil: boolean;
  foilType: string | null;
  priceAtTrade?: number | null;
}

export interface TradeOfferOfferedCard {
  gameKey: string;
  lang: string;
  cardId: string;
  name: string;
  setCode: string;
  setName: string;
  collectorNumber: string;
  imageUrl: string | null;
  quantity: number;
  condition: CardCondition;
  isFoil: boolean;
}

export interface TradeOfferCardOption {
  gameKey: string;
  lang: string;
  cardId: string;
  name: string;
  setCode: string;
  setName: string;
  collectorNumber: string;
  imageUrl: string | null;
}

export interface TradeOfferCardOptionPage {
  cards: TradeOfferCardOption[];
  nextOffset: number | null;
}

export interface TradeOfferCardNameResult {
  option: TradeOfferCardOption;
  printingCount: number;
}

export interface TradeOfferCardNamePage {
  results: TradeOfferCardNameResult[];
  nextOffset: number | null;
}

export interface TradeOfferCardPrintingsPage {
  cards: TradeOfferCardOption[];
  totalCount: number;
  nextOffset: number | null;
}

export interface TradeOfferCash {
  amount: number;
  currency: string;
}

export type TradeOfferOfferKind = "cards" | "cash" | "cardsAndCash" | "nothing";

export interface PublicTradeOffer {
  guid: string;
  status: TradeOfferStatus;
  wanted: TradeOfferWantedCard[];
  offered: TradeOfferOfferedCard[];
  offeredCash: TradeOfferCash | null;
  createdAt: string;
  respondedAt: string | null;
}

export interface TradeOfferWantedPlacement {
  collectionName: string;
  storageLocationGuid: string | null;
  storageLocationName: string | null;
  storagePosition: number | null;
  storageBatchSize?: number | null;
  binNumber: number | null;
}

export interface TradeOffer extends PublicTradeOffer {
  wantedPrices: (number | null)[];
  wantedPlacements?: (TradeOfferWantedPlacement | null)[];
  remainingPickScanIds?: string[] | null;
  pick?: TradeOfferPick;
  offeredCardsAddedAt?: string | null;
  offeredPrices: (number | null)[];
  wantedValue: number;
  offeredValue: number;
  givenCash?: TradeOfferCash | null;
  priceSource: PriceSource;
  guestName: string;
  guestContact: string;
  guestNote: string | null;
  isFromAccount?: boolean;
  isGuestBlocked?: boolean;
  linkKind: TradeOfferLinkKind;
  sourceName: string | null;
  counter?: TradeOfferCounter | null;
  unavailableWantedScanIds?: string[];
}

export interface OutgoingTradeOffer extends PublicTradeOffer {
  linkKind: TradeOfferLinkKind;
  sentToName: string | null;
  guestName: string;
  guestContact: string;
  guestNote: string | null;
  counter?: TradeOfferCounterTerms | null;
  hasUnseenDecline?: boolean;
}

export interface TradeOfferCounterTerms {
  wanted: TradeOfferWantedCard[];
  offered: TradeOfferOfferedCard[];
  offeredCash: TradeOfferCash | null;
  givenCash: TradeOfferCash | null;
  note: string | null;
  counteredAt: string;
}

export interface TradeOfferCounter extends TradeOfferCounterTerms {
  wantedPrices: (number | null)[];
  wantedPlacements: (TradeOfferWantedPlacement | null)[];
  offeredPrices: (number | null)[];
  wantedValue: number;
  offeredValue: number;
}

export type TradeOfferCounterAnswer = "accept" | "decline";

export interface TradeOfferCounterAnswerResult {
  status: TradeOfferStatus;
}

export interface CreatedTradeOfferCounter {
  counteredAt: string;
}

export interface ClaimOutgoingTradeOffersResult {
  claimedCount: number;
}

export interface TradeOffersChangedEvent {
  createdOffer: {
    guestName: string;
    wantedCount: number;
    offeredCount: number;
    offeredCash?: TradeOfferCash | null;
  } | null;
}

export type TradeOfferCardSort = (typeof TRADE_OFFER_CARD_SORTS)[number];

export type TradeOfferReviewCard = TradeOfferWantedCard | TradeOfferOfferedCard;

export interface TradeOfferCardGroup {
  key: string;
  card: TradeOfferReviewCard;
  quantity: number;
  unitPrice: number | null;
  totalPrice: number | null;
  scanIds: string[];
  placements: (TradeOfferWantedPlacement | null)[];
}

export type TradeOfferPlacementSummary =
  | { kind: "storage"; locationName: string; positions: number[]; batchSize: number | null }
  | { kind: "bin"; collectionName: string; binNumbers: number[] }
  | { kind: "collection"; collectionName: string }
  | { kind: "missing"; count: number };

export type TradeOfferLocationSectionKind = "storage" | "bin" | "collection" | "missing";

export interface TradeOfferLocationSection {
  key: string;
  kind: TradeOfferLocationSectionKind;
  name: string;
  binNumber: number | null;
  rows: TradeOfferCardGroup[];
}

export type TradeOfferPickListSectionKind = TradeOfferLocationSectionKind | "picked";

export interface TradeOfferPickListItem {
  scanId: string;
  card: TradeOfferWantedCard;
  price: number | null;
  placement: TradeOfferWantedPlacement | null;
  isPicked: boolean;
}

export interface TradeOfferPickListSection {
  key: string;
  kind: TradeOfferPickListSectionKind;
  name: string;
  binNumber: number | null;
  items: TradeOfferPickListItem[];
}

export interface TradeOfferPickProgress {
  pickedCount: number;
  totalCount: number;
}

export interface TradeOfferPickSplit {
  pickedScanIds: string[];
  remainingScanIds: string[];
}

export interface TradeOfferPick {
  guid: string;
  status: FulfilmentOrderStatus;
}

export type TradeOfferAcceptMode = "pickList" | "askForPick" | "removeNow";

export type TradeOfferAcceptChoice = "pick" | "removeNow";

export interface TradeOfferCounterCreationFlags {
  tradeCounterOffers: boolean;
  mobileShopTools: boolean;
  isPhone: boolean;
}

export interface TradeOfferCounterGivenCard {
  scanId: string;
  name: string;
  subtitle: string;
  imageUrl: string | null;
}

export interface TradeOfferCounterReceivedCard {
  option: TradeOfferCardOption;
  quantity: number;
  condition: CardCondition;
  isFoil: boolean;
}

export interface TradeOfferCounterRequestInput {
  quote: TradeOfferQuoteRequest;
  cash: string;
  cashDirection: InPersonTradeCashDirection;
  note: string;
  removeWantedCardsWhenPicked: boolean;
  pickName: string;
}

export interface TradeOfferAcceptModeInput {
  tradePicksEnabled: boolean;
  hasBusinessTools: boolean;
}

export interface DeclinedUnavailableTradeOffers {
  declinedCount: number;
}

export interface TradeOfferAcceptResult {
  removedCount: number;
  pickGuid?: string | null;
}

export interface TradeOfferPickResult {
  removedCount: number;
  remainingScanIds: string[];
}

export interface TradeOfferQuote {
  priceSource: PriceSource;
  wantedPrices: (number | null)[];
  offeredPrices: (number | null)[];
  wantedValue: number;
  offeredCardsValue: number;
}

export interface TradeOfferBalance {
  getValue: number;
  giveValue: number;
  difference: number;
  hasMissingPrices: boolean;
}

export interface TradeOfferSideTotals {
  totalCards: number;
  uniqueCards: number;
  totalValue: number;
}

export interface AddedTradeOfferOfferedCards {
  addedCount: number;
}

export interface OpenTradeOffersSummary {
  openCount: number;
  pickingCount: number;
  offeredValues: { currency: string; value: number }[];
}

export type TradesInboxKind = (typeof TRADES_INBOX_KINDS)[number];
export type TradesInboxState = (typeof TRADES_INBOX_STATES)[number];

interface TradesInboxItemBase {
  key: string;
  date: string;
  isOpen: boolean;
  searchText: (string | null | undefined)[];
}

export type TradesInboxItem =
  | (TradesInboxItemBase & { kind: "received"; offer: TradeOffer })
  | (TradesInboxItemBase & { kind: "sent"; offer: OutgoingTradeOffer })
  | (TradesInboxItemBase & { kind: "reservations"; requestGuid: string; reservations: MyCardReservation[] });

export interface TradesInboxFilters {
  kind: TradesInboxKind | null;
  state: TradesInboxState | null;
  search: string;
}
