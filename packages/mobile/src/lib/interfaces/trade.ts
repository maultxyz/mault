import type { ReactNode } from "react";
import type {
  CardCondition,
  CardLanguage,
  Collection,
  InPersonTradeGivenCopy,
  InPersonTradeSide,
  MatchedScanDetails,
  ParsedShareLinkUrl,
  PlayingCard,
  PriceSource,
  PublicCard,
  ShareLinkPurpose,
  TradeOfferBalance,
} from "@magic-vault/shared";
import type { InPersonGivenTradeCard } from "@/lib/interfaces/trade-offers";

export type TradeLinkRef = ParsedShareLinkUrl;

export interface OfferedTradeCard {
  key: string;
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
  language?: CardLanguage;
  scannedLang?: string;
}

export interface InPersonTradeDraft {
  given: InPersonGivenTradeCard[];
  received: OfferedTradeCard[];
  receiveCollectionGuid: string | null;
}

export type NewOfferedTradeCard = Omit<OfferedTradeCard, "key" | "quantity">;

export interface TradeDraft {
  link: TradeLinkRef | null;
  wanted: PublicCard[];
  offered: OfferedTradeCard[];
}

export interface TradeLinkInfo {
  name: string;
  purpose: ShareLinkPurpose;
  cashCurrency: string;
  priceSource: PriceSource;
  showsPrices: boolean;
  requiresGuestContact: boolean;
}

export interface TradeGuestBalanceProps {
  balance: TradeOfferBalance;
  priceSource: PriceSource;
  isUpdating: boolean;
}

export interface TradeCardRowProps {
  name: string;
  subtitle: string;
  imageUrl: string | null;
  onPress?: () => void;
  accessibilityHint?: string;
  selected?: boolean;
  value?: string;
  valueAccessibilityLabel?: string;
  right?: ReactNode;
}

export interface TradeQuantityStepperProps {
  cardName: string;
  quantity: number;
  maxQuantity: number;
  onChange: (quantity: number) => void;
}

export interface OfferedTradeCardRowProps {
  card: OfferedTradeCard;
  value?: string;
  valueAccessibilityLabel?: string;
  onQuantityChange: (quantity: number) => void;
  onEditDetails: () => void;
  onRemove: () => void;
}

export interface OfferedTradeCardDetailsSheetProps {
  card: OfferedTradeCard | null;
  onToggleFoil: (card: OfferedTradeCard) => void;
  onConditionChange: (card: OfferedTradeCard, condition: CardCondition) => void;
  defaultLanguage?: string;
  onLanguageChange?: (card: OfferedTradeCard, language: CardLanguage | undefined) => void;
  onClose: () => void;
}

export type AddOfferedCardResult = { isAdded: true } | { isAdded: false; limit: number };

export interface TradeScanNotice {
  noticeId: number;
  kind: "added" | "not-owned" | "limit-reached" | "no-match" | "failed";
  cardName?: string;
  side?: InPersonTradeSide;
  isUnsureMatch?: boolean;
  limit?: number;
  undo?: () => void;
}

export interface InPersonTradeScanInput {
  collection: Collection | null;
  showNotice: (notice: Omit<TradeScanNotice, "noticeId">) => void;
}

export interface InPersonTradeScan {
  addScannedCard: (card: PlayingCard, matched: MatchedScanDetails | null, side: InPersonTradeSide) => Promise<void>;
  copyChoices: InPersonTradeGivenCopy[];
  chooseCopy: (scanId: string) => void;
  cancelCopyChoice: () => void;
}
