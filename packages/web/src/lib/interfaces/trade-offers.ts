import type {
  CardCondition,
  CardLanguage,
  Collection,
  LookingForCardRef,
  OutgoingTradeOffer,
  PublicTradeOffer,
  PriceSource,
  PublicCard,
  TradeOffer,
  TradeOfferBalance,
  TradeOfferCash,
  TradeOfferCounterRequest,
  TradeOfferCounterTerms,
  TradeOfferCardGroup,
  TradeOfferCardNameResult,
  TradeOfferCardOption,
  TradeOfferPickListItem,
  TradeOfferReviewCard,
  TradeOfferWantedPlacement,
  TradeOfferOfferedCard,
  TradeOfferWantedCard,
  TradeOfferFormValues,
  TradesInboxFilters,
  TradesInboxItem,
  TradesInboxKind,
} from "@magic-vault/shared";
import type { TRADE_OFFER_SIDES } from "@/lib/constants/trade-offers";
import type { TFunction } from "i18next";
import type { Dispatch, ReactNode, SetStateAction } from "react";

export interface TradeOfferLink {
  basePath: string;
  linkParams: Record<string, string>;
  draftKey: string;
  requiresGuestContact: boolean;
  requiresGuestAccount: boolean;
}

export interface OfferedCardDraft {
  option: TradeOfferCardOption;
  quantity: number;
  condition: CardCondition;
  isFoil: boolean;
  language?: CardLanguage;
  scannedLang?: string;
}

export interface TradeOfferContextValue {
  wanted: PublicCard[];
  isWanted: (scanId: string) => boolean;
  toggleWanted: (entry: PublicCard) => void;
  removeWanted: (scanId: string) => void;
  clearWanted: () => void;
  restoreWanted: (entries: PublicCard[]) => void;
  offered: OfferedCardDraft[];
  setOffered: Dispatch<SetStateAction<OfferedCardDraft[]>>;
  addOffered: (option: TradeOfferCardOption) => boolean;
  removeOffered: (option: LookingForCardRef) => void;
  replaceWanted: (entries: PublicCard[]) => void;
  openComposer: () => void;
  keepWantedForSignIn: () => void;
}

export interface TradeOfferDraftSnapshot {
  wanted: PublicCard[];
  offered?: OfferedCardDraft[];
  values?: Partial<TradeOfferFormValues>;
}

export interface OutgoingTradeOfferDetailProps {
  offer: OutgoingTradeOffer;
}

export interface TradeOfferProviderProps {
  isActive: boolean;
  draftLinkToken: string | null;
  onOpenComposer: () => void;
  children: ReactNode;
}

export interface TradeOfferPageProps {
  link: TradeOfferLink;
  sourceName: string;
  defaultGameKey: string | null;
  cashCurrency: string;
  priceSource: PriceSource;
  showsPrices: boolean;
  isVisible: boolean;
  onBack: () => void;
  onOpenLookingFor: () => void;
  pageEnd?: ReactNode;
}

export interface TradeOfferReviewBarProps {
  showsPrices: boolean;
}

export interface TradeOfferPanelProps {
  step?: number;
  title: string;
  description: string;
  headingId: string;
  className?: string;
  children: ReactNode;
}

export interface TradeOfferAddCardDialogProps {
  link: TradeOfferLink;
  defaultGameKey: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (draft: OfferedCardDraft) => void;
}

export interface TradeOfferPrintingTileProps {
  option: TradeOfferCardOption;
  isSelected: boolean;
  onSelect: (option: TradeOfferCardOption) => void;
}

export interface TradeOfferCardNameTileProps {
  result: TradeOfferCardNameResult;
  onOpen: (result: TradeOfferCardNameResult) => void;
}

export interface TradeOfferTileSkeletonsProps {
  minWidthClassName: string;
}

export interface TradeOfferOfferedRowProps {
  draft: OfferedCardDraft;
  priceLabel: ReactNode;
  defaultLanguage?: string;
  onChange: (draft: OfferedCardDraft) => void;
  onRemove: () => void;
}

export interface TradeLinkSource {
  kind: "collection" | "storage";
  guid: string;
  name: string;
}

export interface TradeLinkSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface InPersonGivenCardDraft {
  scanId: string;
  name: string;
  subtitle: string;
  imageUrl: string | null;
}

export interface InPersonGivenCardSearchProps {
  selectedScanIds: string[];
  onAdd: (card: InPersonGivenCardDraft) => void;
}

export type InPersonTradeScanNoticeKind =
  | "added-given"
  | "added-received"
  | "not-owned"
  | "limit-reached"
  | "no-match"
  | "failed";

export interface InPersonTradeScanNotice {
  noticeId: number;
  kind: InPersonTradeScanNoticeKind;
  cardName?: string;
  isUnsureMatch?: boolean;
  undo?: () => void;
}

export interface InPersonTradeScanPanelProps {
  collection: Collection;
  givenScanIds: string[];
  receivedCount: number;
  onAddGiven: (card: InPersonGivenCardDraft) => boolean;
  onUndoGiven: (scanId: string) => void;
  onAddReceived: (draft: OfferedCardDraft) => boolean;
  onUndoReceived: (draft: OfferedCardDraft) => void;
  onClose: () => void;
}

export interface InPersonReceivedCardSearchProps {
  collectionGuid: string;
  gameKey: string;
  onAdd: (option: TradeOfferCardOption) => void;
}

export interface TradeOfferGuestBalanceProps {
  balance: TradeOfferBalance;
  priceSource: PriceSource;
  isUpdating: boolean;
}

export interface TradeOfferCardListProps {
  cards: (TradeOfferWantedCard | TradeOfferOfferedCard)[];
  prices?: (number | null)[];
  priceSource?: PriceSource;
}

export interface TradeOfferValueSummaryProps {
  offer: TradeOffer;
}

export interface TradeOfferExchangeColumnProps {
  label: string;
  value: number | null;
  cardCount: number;
  cash: TradeOfferCash | null;
  rows: TradeOfferCardGroup[];
  priceSource: PriceSource;
  isUnpriced: boolean;
  showsPlacement: boolean;
  children?: ReactNode;
}

export interface TradeOfferBalanceLineProps {
  offer: TradeOffer;
}

export interface TradeOfferExchangeBoardProps {
  offer: TradeOffer;
  pickList?: ReactNode;
}

export interface OutgoingTradeOfferExchangeBoardProps {
  offer: OutgoingTradeOffer;
}

export interface TradeOfferCardTileProps {
  row: TradeOfferCardGroup;
  priceSource: PriceSource;
  showsPlacement: boolean;
  showsPrice?: boolean;
}

export interface TradeOfferPartnerBarProps {
  offer: TradeOffer;
}

export type TradeOfferTermsView = "counter" | "original";

export interface SendTradeOfferCounterInput {
  guid: string;
  request: TradeOfferCounterRequest;
}

export interface TradeOfferCounterFormProps {
  offer: TradeOffer;
}

export interface TradeOfferCounterCashProps {
  cash: TradeOfferCash | null;
}

export interface OutgoingTradeOfferCounterProps {
  offer: OutgoingTradeOffer;
  counter: TradeOfferCounterTerms;
}

export interface TradeOfferOfferedCashProps {
  offer: Pick<PublicTradeOffer, "offered" | "offeredCash">;
}

export interface GuestTradeOfferListProps {
  link: TradeOfferLink;
}

export interface TradeOfferRowBadgeProps {
  offer: TradeOffer;
  hidesPending?: boolean;
}

export interface TradesInboxFailure {
  kind: TradesInboxKind;
  retry: () => void;
}

export interface TradesInbox {
  items: TradesInboxItem[];
  listedItems: TradesInboxItem[];
  filters: TradesInboxFilters;
  changeFilters: (changes: Partial<TradesInboxFilters>) => void;
  isLoading: boolean;
  failures: TradesInboxFailure[];
  newReservationGuids: ReadonlySet<string>;
}

export interface TradesInboxViewProps {
  inbox: TradesInbox;
}

export interface TradesInboxMobileSectionProps {
  title: string;
  items: TradesInboxItem[];
  onOpenReservation: (key: string) => void;
}

export interface TradesInboxRowContentProps {
  item: TradesInboxItem;
}

export interface TradesInboxDetailProps {
  item: TradesInboxItem;
  newReservationGuids: ReadonlySet<string>;
}

export interface TradesInboxReservationDrawerProps {
  item: Extract<TradesInboxItem, { kind: "reservations" }> | null;
  newReservationGuids: ReadonlySet<string>;
  onClose: () => void;
}

export interface TradeOfferDetailProps {
  offer: TradeOffer;
}

export interface TradeOfferPickListProps {
  offer: TradeOffer;
  remainingScanIds: string[];
  placements: (TradeOfferWantedPlacement | null)[];
  onPicked: (scanId: string) => void;
  className?: string;
}

export interface TradeOfferPickListRowProps {
  item: TradeOfferPickListItem;
  priceSource: PriceSource;
  onPicked: (scanId: string) => void;
}

export interface TradeOfferPickProgressBarProps {
  pickedCount: number;
  totalCount: number;
}

export type TradeOfferReviewTFunction = TFunction<"common">;

export interface TradeOfferPlacementLine {
  text: string;
  isMissing: boolean;
}

export interface TradeOfferReviewSideProps {
  title: string;
  cards: TradeOfferReviewCard[];
  prices: (number | null)[];
  placements?: (TradeOfferWantedPlacement | null)[];
  priceSource: PriceSource;
  showsPrices?: boolean;
  className?: string;
  children?: ReactNode;
}

export interface TradeOfferReviewRowProps {
  row: TradeOfferCardGroup;
  priceSource: PriceSource;
  showsPlacement: boolean;
  showsPrice?: boolean;
}

export type TradeOfferSide = (typeof TRADE_OFFER_SIDES)[number];

export type TradeOfferConfirmation = "accept" | "decline" | "finish" | null;

export type { TradeOfferAcceptChoice } from "@magic-vault/shared";

export interface UnavailableTradeOffersDialogProps {
  guids: string[];
}

export interface UnavailableTradeOffersNoticeProps {
  offers: readonly TradeOffer[];
}

export interface TradeOfferConflictNoticesProps {
  offer: TradeOffer;
  canCounter: boolean;
}

export interface RespondToTradeOfferInput {
  guid: string;
  accepts: boolean;
  guestName: string;
  removesCardsNow: boolean;
}

export interface TradeOfferHeaderButtonProps {
  isIconOnly?: boolean;
}

export interface TradeOfferReceivedCardsProps {
  offer: TradeOffer;
}
