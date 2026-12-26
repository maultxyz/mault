import type { ReactNode } from "react";
import type {
  OutgoingTradeOffer,
  PriceSource,
  PublicTradeOffer,
  TradeOffer,
  TradeOfferCardGroup,
  TradeOfferCardOption,
  TradeOfferCash,
  TradeOfferCounterTerms,
  TradeOfferPickListItem,
  TradeOfferReviewCard,
  TradeOfferStatus,
  TradeOfferWantedPlacement,
  TradesInboxItem,
} from "@magic-vault/shared";
import type { MyCardReservationGroup } from "@/lib/interfaces/card-reservations";
import type { TRADE_OFFER_SIDES } from "@/lib/constants/trade-offers";
import type { StatusTone } from "@/lib/interfaces/theme";

export interface TradesInboxRowProps {
  item: TradesInboxItem;
  newReservationGuids: ReadonlySet<string>;
  onOpenReservation: (group: MyCardReservationGroup) => void;
}

export interface TradesInboxSectionProps {
  title: string;
  items: TradesInboxItem[];
  newReservationGuids: ReadonlySet<string>;
  onOpenReservation: (group: MyCardReservationGroup) => void;
}

export type TradeOfferStatusTones = Record<TradeOfferStatus, StatusTone>;

export interface TradeOfferReviewSideProps {
  title: string;
  cards: TradeOfferReviewCard[];
  prices: (number | null)[];
  placements?: (TradeOfferWantedPlacement | null)[];
  priceSource: PriceSource;
  showsPrices?: boolean;
  children?: ReactNode;
}

export interface TradeOfferOfferedCashProps {
  offer: Pick<PublicTradeOffer, "offered" | "offeredCash">;
}

export interface TradeOfferReviewRowProps {
  row: TradeOfferCardGroup;
  priceSource: PriceSource;
  showsPlacement: boolean;
  showsPrice?: boolean;
}

export type TradeOfferSide = (typeof TRADE_OFFER_SIDES)[number];

export interface TradeOfferPicking {
  remainingScanIds: string[];
  placements: (TradeOfferWantedPlacement | null)[];
  pickError: string | null;
  undoablePickScanIds: ReadonlySet<string>;
  markPicked: (scanId: string) => void;
  undoPick: (scanId: string) => void;
  finish: () => void;
  isFinishing: boolean;
}

export interface TradeOfferPickListProps {
  offer: TradeOffer;
  remainingScanIds: string[];
  placements: (TradeOfferWantedPlacement | null)[];
  undoablePickScanIds: ReadonlySet<string>;
  onPicked: (scanId: string) => void;
  onUndoPick: (scanId: string) => void;
}

export interface TradeOfferPickListRowProps {
  item: TradeOfferPickListItem;
  priceSource: PriceSource;
  isUndoable: boolean;
  onPicked: (scanId: string) => void;
  onUndoPick: (scanId: string) => void;
}

export interface TradeOfferReceivedCardsProps {
  offer: TradeOffer;
}

export interface TradeOfferReviewProps {
  offer: TradeOffer;
}

export interface OutgoingTradeOfferReviewProps {
  offer: OutgoingTradeOffer;
}

export interface DeclinedTradeOfferAlertsProps {
  offers: OutgoingTradeOffer[];
  onOpenSentTradeOffer: (guid: string) => void;
}

export interface OutgoingTradeOfferCounterProps {
  offer: OutgoingTradeOffer;
  counter: TradeOfferCounterTerms;
}

export interface TradeOfferCounterCashProps {
  cash: TradeOfferCash | null;
}

export type NewTradeSheet = "kind" | "source";

export interface NewTradeSheetsProps {
  openSheet: NewTradeSheet | null;
  onOpenSheetChange: (sheet: NewTradeSheet | null) => void;
}

export interface InPersonGivenTradeCard {
  scanId: string;
  name: string;
  subtitle: string;
  imageUrl: string | null;
}

export interface TradeGivenCardSearchProps {
  selectedScanIds: string[];
  onAdd: (card: InPersonGivenTradeCard) => boolean;
}

export interface TradeCatalogCardSearchProps {
  collectionGuid: string;
  gameKey: string;
  onAdd: (option: TradeOfferCardOption) => boolean;
}

export interface TradeOfferCounterFormProps {
  offer: TradeOffer;
}

export interface TradeOfferReviewSkeletonProps {
  hasValueSummary: boolean;
}

export interface TradeOfferResponseChoice {
  accepts: boolean;
  removesCardsNow: boolean;
}
