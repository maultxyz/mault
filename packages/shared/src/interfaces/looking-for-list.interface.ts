import type {
  LOOKING_FOR_CARD_SORTS,
  LOOKING_FOR_LIST_SAVE_ERROR_CODES,
} from "../constants/looking-for-list.constant";
import type {
  CollectionCsvFormatKey,
  CollectionCsvImportRow,
  CollectionCsvUnmatchedRow,
} from "./collection-csv-import.interface";
import type { Result } from "./result.interface";
import type { TradeOfferCardOption } from "./trade-offers.interface";

export interface LookingForCardRef {
  gameKey: string;
  lang: string;
  cardId: string;
}

export type LookingForCard = TradeOfferCardOption;

export interface LookingForListCard extends LookingForCard {
  rarity: string;
  largeImageUrl: string | null;
}

export interface LookingForManagedCard extends LookingForListCard {
  position: number;
  addedAt: string;
  mostWantedRank: number | null;
  marketPrice: number | null;
}

export type LookingForCardSort = (typeof LOOKING_FOR_CARD_SORTS)[number];

export interface LookingForCardsRequest {
  search: string;
  gameKey: string | null;
  sort: LookingForCardSort;
  page: number;
  pageSize: number;
}

export interface LookingForGameCount {
  key: string;
  name: string;
  count: number;
}

export interface LookingForOverview {
  canEdit: boolean;
  mostWanted: LookingForManagedCard[];
  games: LookingForGameCount[];
}

export interface PublicLookingForOverview {
  usesFullList: boolean;
  mostWanted: LookingForListCard[];
  games: LookingForGameCount[];
}

export interface LookingForMatches {
  canEdit: boolean;
  cards: LookingForManagedCard[];
}

export interface LookingForCardAddition extends LookingForCardRef {
  position?: number;
  addedAt?: string;
  mostWantedRank?: number;
}

export interface LookingForImport {
  kind: "empty" | "list" | "csv";
  csvText: string;
  format: CollectionCsvFormatKey;
  hasNameColumn: boolean;
  rows: CollectionCsvImportRow[];
  skippedRows: number;
  unrecognizedLanguages: string[];
  isOverRowLimit: boolean;
}

export interface LookingForCsvImportRequest {
  gameKey: string;
  lang: string;
  rows: CollectionCsvImportRow[];
}

export interface LookingForCsvImportResult {
  newCardCount: number;
  alreadyListedCount: number;
  unmatchedRowCount: number;
  unmatchedRows: CollectionCsvUnmatchedRow[];
  newCards: LookingForCard[];
}

export interface LookingForListSettings {
  cards: LookingForCard[];
  canEdit: boolean;
}

export interface LookingForListFormValues {
  cards: LookingForCard[];
}

export type LookingForListSaveErrorCode = (typeof LOOKING_FOR_LIST_SAVE_ERROR_CODES)[number];

export type LookingForChangeResult = Result<{ totalCount: number }> & {
  errorCode?: LookingForListSaveErrorCode;
};

export type LookingForListSaveResult = Result<LookingForListSettings> & {
  errorCode?: LookingForListSaveErrorCode;
};
