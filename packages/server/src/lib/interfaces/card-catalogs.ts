import type { CardCatalogEntry, CardCatalogFile } from "@magic-vault/shared";

export interface CardCatalogSourceFingerprint {
  cardCount: number;
  fingerprint: string;
}

export interface ExportedCardCatalogFile extends CardCatalogFile {
  path: string;
}

export interface CardCatalogExportOptions {
  outputDirectory: string;
  previousEntry: CardCatalogEntry | undefined;
  exportedAt: string;
}

export interface CardCatalogImportOptions {
  force: boolean;
  log: (message: string) => void;
}

export interface CardCatalogImportResult {
  gameKey: string;
  lang: string;
  skipped: boolean;
  newCards: number;
  updatedCards: number;
  removedCards: number;
}

export interface CardCatalogGameImportResult {
  gameKey: string;
  addedGame: boolean;
  printingMarkReferences: number;
}

export interface InstalledCardCatalog {
  gameKey: string;
  lang: string;
  fileSha256: string;
}

export interface ExportedCardRow {
  card_id: string;
  name: string;
  set_code: string;
  collector_number: string | null;
  embedding: string;
  back_embedding: string | null;
  data: unknown;
  set_name: string | null;
  rarity: string | null;
  color_identity: string[] | null;
  search_text: string | null;
  image_small: string | null;
  printing_mark_groups: unknown;
  printing_mark_version: number | null;
  embedding_version: number;
  source_data_hash: string | null;
}
