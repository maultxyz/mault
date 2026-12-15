import type { Control } from "react-hook-form";
import type { LookingForCard, LookingForListFormValues, TradeOffer } from "@magic-vault/shared";
import type { TRADE_SCREEN_TABS } from "@/lib/constants/looking-for";
import type { TradeLinkRef } from "@/lib/interfaces/trade";

export interface LookingForListDraft {
  control: Control<LookingForListFormValues>;
  canEdit: boolean;
  openCardPicker: () => void;
  isLoading: boolean;
  isLoadError: boolean;
  isRetryingLoad: boolean;
  retryLoad: () => void;
  refresh: () => Promise<unknown>;
  isDirty: boolean;
  isSaving: boolean;
  saveError: boolean;
  save: () => void;
  discard: () => void;
}

export interface LookingForPick {
  cards: LookingForCard[];
}

export interface LookingForCardsSectionProps {
  control: Control<LookingForListFormValues>;
  disabled: boolean;
  onAddCards: () => void;
}

export interface TradeLookingForSectionProps {
  link: TradeLinkRef;
}

export type TradeScreenTab = (typeof TRADE_SCREEN_TABS)[number];

export interface TradeLookingForUpdateProps {
  offer: TradeOffer;
}

export interface TradeLookingForUpdate {
  matchedCards: LookingForCard[];
  canEdit: boolean;
  isSaving: boolean;
  removeMatchedCards: () => void;
}

export interface LookingForSettingsSectionsProps {
  draft: LookingForListDraft;
}
