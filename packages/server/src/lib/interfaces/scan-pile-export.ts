import type { ExportableCard, PlayingCard } from "@magic-vault/shared";
import type { ResolvedCardSearch } from "./card-search";

export interface ScanPileExportCards {
  cards: ExportableCard[];
  missingCardCount: number;
}

export type FindCatalogCards = (resolved: ResolvedCardSearch, ids: string[]) => Promise<Map<string, PlayingCard>>;
