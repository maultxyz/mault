export interface CardCatalogFile {
  name: string;
  bytes: number;
  sha256: string;
}

export interface CardCatalogEntry {
  gameKey: string;
  lang: string;
  cardCount: number;
  sourceFingerprint: string;
  exportedAt: string;
  file: CardCatalogFile;
}

export interface CardCatalogGameEntry {
  gameKey: string;
  name: string;
  file: CardCatalogFile;
  catalogs: CardCatalogEntry[];
}

export interface CardCatalogManifest {
  formatVersion: number;
  generatedAt: string;
  embeddingVersion: number;
  printingMarkVersion: number;
  games: CardCatalogGameEntry[];
}

export interface CardCatalogGameDefinition {
  key: string;
  name: string;
  fieldDefinitions: unknown;
  foilTypes: unknown;
  apiDocsUrl: string | null;
  cardThickness: number | null;
  cardBackEmbedding: string | null;
  cardBackRotatedEmbedding: string | null;
  cardBackEmbeddingVersion: number | null;
  cardBackImage: string | null;
}

export interface CardCatalogPrintingMarkReference {
  regionKey: string;
  groupKey: string;
  cardCount: number;
  sums: number[];
  squares: number[];
  version: number;
}

export interface CardCatalogGameFile {
  formatVersion: number;
  game: CardCatalogGameDefinition;
  printingMarkReferences: CardCatalogPrintingMarkReference[];
}

export interface CardCatalogCardLine {
  cardId: string;
  name: string;
  setCode: string;
  collectorNumber: string | null;
  embedding: string;
  backEmbedding: string | null;
  data: unknown;
  setName: string | null;
  rarity: string | null;
  colorIdentity: string[] | null;
  searchText: string | null;
  imageSmall: string | null;
  printingMarkGroups: unknown;
  printingMarkVersion: number | null;
  embeddingVersion: number;
  sourceDataHash: string | null;
}

export interface CardCatalogSelection {
  gameKeys: readonly string[] | null;
  languages: readonly string[] | null;
}

export interface SelectedCardCatalog {
  game: CardCatalogGameEntry;
  catalog: CardCatalogEntry;
}
