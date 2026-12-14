import type {
  CardCondition,
  OutgoingTradeOffer,
  PublicTradeOffer,
  PriceSource,
  PublicCard,
  TradeOffer,
  TradeOfferBalance,
  TradeOfferCardGroup,
  TradeOfferCardOption,
  TradeOfferPickListItem,
  TradeOfferReviewCard,
  TradeOfferWantedPlacement,
  TradeOfferOfferedCard,
  TradeOfferWantedCard,
  TradeOfferFormValues,
} from "@magic-vault/shared";
import type { TRADE_OFFER_SIDES, TRADES_BOXES } from "@/lib/constants/trade-offers";
import type { TFunction } from "i18next";
import type { ReactNode } from "react";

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
}

export interface TradeOfferContextValue {
  wanted: PublicCard[];
  isWanted: (scanId: string) => boolean;
  toggleWanted: (entry: PublicCard) => void;
  removeWanted: (scanId: string) => void;
  clearWanted: () => void;
  replaceWanted: (entries: PublicCard[]) => void;
  openComposer: () => void;
  keepWantedForSignIn: () => void;
}

export interface TradeOfferDraftSnapshot {
  wanted: PublicCard[];
  offered?: OfferedCardDraft[];
  values?: Partial<TradeOfferFormValues>;
}

export type TradesBox = (typeof TRADES_BOXES)[number];

export interface TradesBoxSwitchProps {
  box: TradesBox;
  onChange: (box: TradesBox) => void;
}

export interface TradeOfferLibraryProps {
  box: TradesBox;
}

export interface OutgoingTradeOfferRowProps {
  offer: OutgoingTradeOffer;
}

export interface OutgoingTradeOfferDetailProps {
  offer: OutgoingTradeOffer;
}

export interface TradeOfferProviderProps {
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
}

export interface TradeOfferPanelProps {
  step: number;
  title: string;
  description: string;
  headingId: string;
  className?: string;
  children: ReactNode;
}

export interface TradeOfferCardSearchProps {
  link: TradeOfferLink;
  defaultGameKey: string | null;
  onAdd: (option: TradeOfferCardOption) => void;
}

export interface TradeOfferOfferedRowProps {
  draft: OfferedCardDraft;
  priceLabel: ReactNode;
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

export interface TradeOfferOfferedCashProps {
  offer: Pick<PublicTradeOffer, "offered" | "offeredCash">;
}

export interface GuestTradeOfferListProps {
  link: TradeOfferLink;
}

export interface TradeOfferLibraryRowProps {
  offer: TradeOffer;
}

export interface TradeOfferCardStackCard {
  key: string;
  name: string;
  imageUrl: string | null;
}

export interface TradeOfferCardStackProps {
  cards: TradeOfferCardStackCard[];
}

export interface TradeOfferRowSideProps {
  label: string;
  cards: TradeOfferCardStackCard[];
  cardCount: number;
  value?: ReactNode;
  cash?: string | null;
}

export interface TradeOfferRowBalanceProps {
  offer: TradeOffer;
}

export interface TradeOfferStatsProps {
  offers: TradeOffer[];
}

export interface OutgoingTradeOfferStatsProps {
  offers: OutgoingTradeOffer[];
}

export interface TradeOfferLibrarySectionProps {
  title: string;
  offers: TradeOffer[];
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

export interface TradeOfferHeaderButtonProps {
  isIconOnly?: boolean;
}

export interface TradeOfferReceivedCardsProps {
  offer: TradeOffer;
}
