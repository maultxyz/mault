import type { Game } from "./games.interface";

export interface Collection {
  guid: string;
  name: string;
  isActive: boolean;
  cardCount: number;
  previewImages: string[];
  game: Game | null;
  lang: string;
  matchAllLanguages: boolean;
  matchLanguages?: string[];
  sortsByGame: boolean;
  isPrivate?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type CollectionMatchLanguageSettings = Pick<
  Collection,
  "lang" | "matchAllLanguages" | "matchLanguages"
>;

export interface CollectionsChangedEvent {
  guid?: string;
  guids?: string[];
  onlyScanSaves?: boolean;
}

export interface MoveCardsToCollectionResult {
  moved: number;
}

export interface ScanLockInfo {
  userId: string;
  displayName: string;
  expiresAt: number;
}
