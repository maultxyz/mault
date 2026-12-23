import type { QueryKey } from "@tanstack/react-query";
import type { CardCondition, CardStorageLocation } from "@magic-vault/shared";

export interface CardDeletionRequest {
  collectionGuid: string;
  scanIds: string[];
  message?: string;
  onHidden?: () => void;
  onRestored?: () => void;
  onCommitted?: () => void;
}

export type CardCacheSnapshot = Array<[QueryKey, unknown]>;

export interface CardCachePatch {
  isFoil?: boolean;
  foilType?: string | null;
  stamp?: string | null;
  condition?: CardCondition;
  language?: string;
  reviewed?: boolean;
  corrected?: boolean;
  lowConfidenceMatch?: boolean;
  storageLocation?: CardStorageLocation | null;
}

export interface CardCachePatchContext {
  snapshot: CardCacheSnapshot;
}

export type CardReviewKind = "confirm" | "review";
