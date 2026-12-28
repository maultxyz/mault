import type { BulkJobQueued } from "./bulk-jobs.interface";
import type { CardCondition, CardmarketCondition, ConditionScale } from "./card-condition.interface";
import type { CardLanguage } from "./card-language.interface";

export type CollectionCsvFormatKey =
  | "manabox"
  | "helvault"
  | "dragonShield"
  | "tcgplayerApp"
  | "tcgplayerSeller"
  | "mault"
  | "deckbox"
  | "archidekt"
  | "moxfield"
  | "powertools"
  | "generic";

export type CollectionCsvImportField =
  | "name"
  | "setCode"
  | "setName"
  | "collectorNumber"
  | "catalogId"
  | "quantity"
  | "foil"
  | "condition"
  | "language"
  | "cost";

export interface CollectionCsvFormat {
  key: Exclude<CollectionCsvFormatKey, "generic">;
  label: string;
  detectHeaders: readonly string[];
  columns: Partial<Record<CollectionCsvImportField, readonly string[]>>;
  conditionScale?: ConditionScale;
  needsCardmarketConditions?: boolean;
}

export interface CollectionCsvParseOptions {
  cardmarketConditions?: boolean;
  conditionScale?: ConditionScale;
}

export interface CollectionCsvImportRow {
  lineNumber: number;
  name: string;
  setCode: string | null;
  setName: string | null;
  collectorNumber: string | null;
  catalogId: string | null;
  quantity: number;
  isFoil: boolean | null;
  condition: CardCondition | null;
  cardmarketCondition?: CardmarketCondition | null;
  language: CardLanguage | null;
  cost: number | null;
}

export interface CollectionCsvParseResult {
  format: CollectionCsvFormatKey;
  rows: CollectionCsvImportRow[];
  skippedRows: number;
  hasNameColumn: boolean;
  unrecognizedLanguages?: string[];
}

export interface CollectionCsvImportRequest {
  rows: CollectionCsvImportRow[];
  includeMatchedRows?: boolean;
}

export interface CollectionCsvMatchedRow {
  lineNumber: number;
  quantity: number;
  name: string;
  setCode: string;
  setName: string;
  collectorNumber: string;
}

export type CollectionCsvUnmatchedRow = Pick<
  CollectionCsvImportRow,
  "lineNumber" | "name" | "setCode" | "collectorNumber" | "quantity"
>;

export interface CollectionCsvImportResult extends BulkJobQueued {
  matchedCopies: number;
  importedCopies: number;
  unmatchedRowCount: number;
  unmatchedRows: CollectionCsvUnmatchedRow[];
  matchedRows?: CollectionCsvMatchedRow[];
}
