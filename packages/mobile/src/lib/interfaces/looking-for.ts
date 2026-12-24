import type { Control } from "react-hook-form";
import type {
  LookingForCard,
  LookingForCardSort,
  LookingForChangeResult,
  LookingForCsvImportRequest,
  LookingForCsvImportResult,
  LookingForGameCount,
  LookingForListCard,
  LookingForListFormValues,
  LookingForManagedCard,
  PublicLookingForOverview,
  TradeOffer,
} from "@magic-vault/shared";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { TRADE_SCREEN_TABS } from "@/lib/constants/looking-for";
import type { TradeLinkRef } from "@/lib/interfaces/trade";

export interface LookingForListFilters {
  search: string;
  gameKey: string | null;
  sort: LookingForCardSort;
}

export interface LookingForChange {
  updateCaches: () => void;
  send: () => Promise<LookingForChangeResult>;
}

export interface LookingForListFilterFieldsProps {
  filters: LookingForListFilters;
  games: LookingForGameCount[];
  onChange: (filters: LookingForListFilters) => void;
}

export interface LookingForMostWantedGridProps<Card extends LookingForListCard> {
  cards: Card[];
  isSelected?: (card: Card) => boolean;
  onPressCard?: (card: Card) => void;
}

export interface LookingForCatalogSearchProps {
  notice?: ReactNode;
  renderCards: (cards: LookingForCard[]) => ReactNode;
}

export interface LookingForImportFormValues {
  text: string;
}

export interface LookingForImportFile {
  fileName: string;
  text: string;
}

export interface LookingForImportPreviewRequest extends LookingForCsvImportRequest {
  id: number;
}

export interface LookingForImportReviewProps {
  preview: UseQueryResult<LookingForCsvImportResult>;
}

export interface LookingForAddResultsProps {
  cards: LookingForCard[];
}

export interface LookingForCardActionsSheetProps {
  card: LookingForManagedCard | null;
  mostWanted: LookingForManagedCard[];
  onChangeMostWanted: (cards: LookingForManagedCard[]) => void;
  onRemove: (card: LookingForManagedCard) => void;
  onClose: () => void;
}

export interface TradeLookingForBoardProps {
  link: TradeLinkRef;
  overview: PublicLookingForOverview;
}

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
