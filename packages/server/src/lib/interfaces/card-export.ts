import type { CsvExportTemplate, ExportableCard, FieldMeta, OrgPricing, UnmatchedExportCard } from "@magic-vault/shared";

export interface CardExportGame {
  key: string;
  name: string;
  fieldDefinitions: FieldMeta[];
}

export interface CardExportInput {
  format: string;
  customTemplate: CsvExportTemplate | null;
  combineDuplicates: boolean;
  includesUnmatchedCards?: boolean;
  cards: ExportableCard[];
  gameKeys: (string | null)[];
  game: CardExportGame | null;
  exportName: string;
  pricing: OrgPricing;
  listingPricesByEntryKey?: Record<string, number>;
  writesCardmarketConditions?: boolean;
}

export type CardExportResult =
  | { success: true; csv: string; filename: string; unmatchedCards?: UnmatchedExportCard[] }
  | { success: false; message: string };
