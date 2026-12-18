import type { CollectionCardsQuery } from "@magic-vault/shared";

export interface CardsPageRequest {
  guid: string;
  orgId: string;
  query: CollectionCardsQuery;
  page: number;
  pageSize: number;
  countsAlternativeMatches: boolean;
}
