import type { PUBLIC_BROWSE_VIEWS } from "@/lib/constants/looking-for-list";
import type {
  LookingForCard,
  LookingForCardRef,
  LookingForCardsRequest,
  LookingForChangeResult,
  LookingForCsvImportRequest,
  LookingForCsvImportResult,
  LookingForGameCount,
  LookingForListCard,
  LookingForListFormValues,
  LookingForManagedCard,
  PublicGame,
  PublicLookingForOverview,
  TradeOffer,
} from "@magic-vault/shared";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { Control } from "react-hook-form";

export interface LookingForChange {
  updateCaches: () => void;
  send: () => Promise<LookingForChangeResult>;
}

export interface LookingForCardTableColumn<Card> {
  key: string;
  label: string;
  alignsEnd?: boolean;
  render: (card: Card) => ReactNode;
}

export interface LookingForCardTableSelection<Card> {
  isSelected: (card: Card) => boolean;
  onToggle: (card: Card) => void;
  onToggleAll: () => void;
}

export interface LookingForCardTableProps<Card extends LookingForListCard> {
  cards: Card[];
  games: LookingForGameCount[];
  columns?: LookingForCardTableColumn<Card>[];
  selection?: LookingForCardTableSelection<Card>;
  renderActions?: (card: Card) => ReactNode;
}

export interface LookingForListToolbarProps {
  request: LookingForCardsRequest;
  games: LookingForGameCount[];
  onChange: (request: LookingForCardsRequest) => void;
}

export interface LookingForMostWantedTileProps {
  card: LookingForListCard;
  children?: ReactNode;
}

export interface LookingForMostWantedSectionProps {
  cards: LookingForManagedCard[];
  canEdit: boolean;
  onChange: (cards: LookingForManagedCard[]) => void;
  onAddCards: () => void;
}

export interface LookingForListedSectionProps {
  games: LookingForGameCount[];
  canEdit: boolean;
  onAddCards: () => void;
  onRemove: (cards: LookingForManagedCard[]) => void;
  onMarkMostWanted: (cards: LookingForManagedCard[]) => void;
}

export interface LookingForAddDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mostWanted: LookingForManagedCard[];
  onAdd: (card: LookingForCard) => Promise<boolean>;
  onToggleMostWanted: (card: LookingForCard) => void;
}

export interface LookingForCatalogChoice {
  games: PublicGame[];
  gameKey: string;
  gameName: string;
  languages: string[];
  language: string;
  chooseGame: (gameKey: string) => void;
  chooseLanguage: (language: string) => void;
}

export interface LookingForCatalogFieldsProps {
  choice: LookingForCatalogChoice;
  disabled: boolean;
}

export interface LookingForImportFormValues {
  text: string;
}

export interface LookingForImportPreviewRequest extends LookingForCsvImportRequest {
  id: number;
}

export interface LookingForImportReviewProps {
  preview: UseQueryResult<LookingForCsvImportResult>;
}

export interface LookingForOfferToggleProps {
  card: LookingForListCard;
}

export interface PublicLookingForBoardProps {
  source: PublicLookingForSource;
  overview: PublicLookingForOverview;
}

export interface PublicLookingForSource {
  path: string;
  params: Record<string, string>;
}

export interface PublicLookingForPanelProps {
  cards: LookingForCard[];
}

export interface LookingForOfferSuggestionsProps {
  source: PublicLookingForSource;
  offeredCards: LookingForCard[];
  canAddMore: boolean;
  onAdd: (card: LookingForCard) => void;
  onOpenFullList: () => void;
}

export interface LookingForListSectionProps {
  control: Control<LookingForListFormValues>;
  disabled: boolean;
  canEdit: boolean;
}

export interface LookingForCardSearchProps {
  selectedCards: LookingForCardRef[];
  disabled: boolean;
  isUnlimited?: boolean;
  resultsClassName?: string;
  renderExtraAction?: (card: LookingForCard) => ReactNode;
  onAdd: (card: LookingForCard) => void;
}

export type PublicBrowseView = (typeof PUBLIC_BROWSE_VIEWS)[number];

export interface TradeLookingForUpdateProps {
  offer: TradeOffer;
}
