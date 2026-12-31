import type {
  CardSearchDiagnostics,
  CardSearchEmbeddings,
  OcrDiagnostics,
  OcrReadout,
  OcrRegionReadouts,
  PlayingCard,
  PrintedLanguageCodeMatch,
  PrintingMarkGroups,
  PrintingMarkMatch,
  PrintingMarkScanGrids,
  SearchCardMatch,
} from "@magic-vault/shared";
import type { SQL } from "drizzle-orm";
import type { CardFaceMatch } from "./card-match-index";

export interface DetectedFlagChoice {
  match: PrintedLanguageCodeMatch;
  face: CardFaceMatch | null;
}

export interface CardMatchRow {
  id: string;
  cardId: string;
  lang: string;
  setCode: string;
  distance: number;
}

export interface PrintingQuery {
  setCode: string | null;
  number: string;
  name?: string;
}

export interface TcgplayerSubTypes {
  price: string[];
  priceFoil: string[];
}

export interface TcgplayerProductCandidate {
  name: string;
  rarity: string | null;
  groupName: string | null;
}

export interface TcgplayerProductMatch {
  numbers: string[];
  accepts(product: TcgplayerProductCandidate): boolean;
  requiredGroupNames?: string[];
}

export interface TcgplayerFinishProduct {
  foilType: string;
  productId: number;
  subTypes: string[];
}

export interface TcgplayerStampProduct {
  stamp: string;
  isFoil: boolean;
  productId: number;
  subTypes: string[];
}

export interface TcgplayerEditionSubTypes {
  firstEdition: TcgplayerSubTypes;
  unlimited: TcgplayerSubTypes;
}

export interface TcgplayerPricing {
  categoryId: number;
  foilTypeOfVariant?(variantWithoutEdition: string): string;
  subTypes(card: PlayingCard): TcgplayerSubTypes;
  finishProducts?(card: PlayingCard): TcgplayerFinishProduct[];
  mainFoilTypes?(card: PlayingCard): string[];
  mainProductHasFoilType?(card: PlayingCard, foilType: string): boolean;
  hasNoFoilVariants?: boolean;
  stampProducts?(card: PlayingCard): TcgplayerStampProduct[];
  stampSubTypes?: Record<string, string[]>;
  tokenPairingsSql?: SQL;
  separateProductIdsSql?: SQL;
  editionSubTypes?: TcgplayerEditionSubTypes;
  productIdFromRaw?(card: PlayingCard): string | number | null | undefined;
  productIdSql?: SQL;
  productMatch?(card: PlayingCard): TcgplayerProductMatch | null;
}

export interface CardmarketPricing {
  gameId: number;
  siteGamePath?: string;
  listsFoilOnlyCardsAsRegular?: "always" | "whenSoleFinish";
  hasOneProductForAllEditions?: boolean;
  foilColumnFoilType?: string;
  productIdFromRaw?(card: PlayingCard): string | number | null | undefined;
  productIdSql?: SQL;
  productNames?(card: PlayingCard): string[];
}

export interface CardKingdomPricing {
  scryfallIdFromRaw(card: PlayingCard): string | null | undefined;
}

export interface ManapoolPricing {
  scryfallIdFromRaw(card: PlayingCard): string | null | undefined;
}

export interface FoilPrintingVariants {
  isSameArtwork(card: PlayingCard, other: PlayingCard): boolean;
  matchesFoilType(card: PlayingCard, foilType: string | null): boolean;
}

export interface ClientPrintingMarks {
  printingMarkGrids: PrintingMarkScanGrids | null;
  printedLanguageCode: boolean | null;
  playPokemonStamp: boolean | null;
}

export interface PrintedCollectorLine {
  setCode: string;
  collectorNumber: string | null;
}

export interface CardSearchAdapter {
  defaultUrl: string;
  urlForLang?(lang: string): string;
  normalizeStored(raw: unknown, id: string, lang: string): PlayingCard | null;
  priceRefreshDataSql?: SQL;
  rarePrintingSql?: SQL;
  promoPrintingSql?: SQL;
  printedLanguageCodeSql?: SQL;
  printedSetTotalSql?: SQL;
  playPokemonStampSql?: SQL;
  releasedAtSql?: SQL;
  releaseSequenceSql?: SQL;
  excludedFromMatchingSql?: SQL;
  ocrMatchesByPrintedSetAndNumber?: boolean;
  confirmsPrintingOnlyFromCollectorLine?: boolean;
  readPrintedPromoMarker?(setLine: string): boolean | null;
  printedCollectorLine?(
    setCode: string,
    collectorNumber: string | null,
  ): PrintedCollectorLine | null;
  printingMarkGroups?(card: PlayingCard): PrintingMarkGroups;
  foilPrintingVariants?: FoilPrintingVariants;
  sourceListsNonFoilPrinting?(card: PlayingCard): boolean;
  sourceListsOnlyNonFoilPrinting?(card: PlayingCard): boolean;
  tcgplayer?: TcgplayerPricing;
  cardmarket?: CardmarketPricing;
  cardkingdom?: CardKingdomPricing;
  manapool?: ManapoolPricing;
}

export interface GroupedCatalogSearchSqlParams {
  adapter: CardSearchAdapter;
  gameKey: string;
  preferredLang: string;
  matchBranches: SQL[];
  printingFilter: SQL;
  printingMatch: SQL | undefined;
  exactName: string;
  offset: number;
  limit: number;
}

export interface CardPrintingsSqlParams {
  adapter: CardSearchAdapter;
  gameKey: string;
  lang: string;
  cardName: string;
  offset: number;
  limit: number;
}

export type GroupedCatalogSearchRow = {
  card_id: string;
  lang: string;
  data: unknown;
  printing_count: number;
};

export type CardPrintingRow = {
  card_id: string;
  lang: string;
  data: unknown;
  total_count: number;
};

export interface ResolvedCardSearch {
  adapter: CardSearchAdapter;
  gameKey: string;
  baseUrl: string;
  lang: string;
  searchAllLanguages?: boolean;
  onlyLanguage?: string;
}

export interface CollectionMatchScope {
  gameKey: string;
  lang: string;
  matchAllLanguages: boolean;
  matchLanguages?: string[];
}

export interface CollectionMatchTarget {
  scope: CollectionMatchScope | null;
  sortsByGame: boolean;
}

export interface SyncSourceCard {
  id: string;
  name: string;
  setCode: string;
  imageUrl: string | undefined;
  printingMarkImageUrl?: string;
  fallbackImageUrl?: string;
  prefersLinkedProductImage?: boolean;
  backImageUrl?: string;
  hasPartialData?: boolean;
  data: string;
}

export type SyncSourceCardDetail = Omit<SyncSourceCard, "id">;

export interface FetchOneResult {
  card: SyncSourceCardDetail | null;
  urls: string[];
}

export interface SyncSource {
  gameKey: string;
  label: string;
  defaultUrl: string;
  fetchHeaders: Record<string, string>;
  languages: string[];
  volatileDataKeys?: string[];
  withoutVolatileData?(data: unknown): unknown;
  canonicalLanguageData?: { lang: string; keys: string[] };
  fetchCards(
    baseUrl: string,
    addLog: (msg: string) => void,
    lang?: string,
    signal?: AbortSignal,
  ): Promise<SyncSourceCard[]>;
  fetchOne(id: string, baseUrl: string, lang?: string): Promise<FetchOneResult>;
}

export interface TextRankedPrintingEvidence {
  isPreferredSet: boolean;
  matchesPrintedPromo: boolean;
  matchesPrintedLanguageCode: boolean;
  matchesPlayPokemonStamp: boolean;
  setLineMatch: boolean;
  letteredNumberMatch: boolean;
  numberMatch: boolean;
  setTotalMatch: boolean;
  rarePrinting: boolean;
  distance: number;
}

export interface TextRankedPrinting extends TextRankedPrintingEvidence {
  id: string;
  cardId: string;
  lang: string;
  setCode: string;
  collectorNumber: string | null;
  printedSetCode: string;
  printingMarkGroups: PrintingMarkGroups | null;
}

export interface CardMatchCandidate {
  cardId: string;
  lang: string;
  name: string;
  setCode: string;
  collectorNumber: string | null;
  rarePrinting: boolean;
  distance: number;
  leaderDistance: number;
}

export interface RegularPrintingChoice {
  match: CardMatchCandidate;
  face: CardFaceMatch;
}

export interface CardMatchSearchResult {
  message: string;
  success: true;
  data: SearchCardMatch[] | null;
  nearestDistance: number | null;
  diagnostics?: CardSearchDiagnostics;
  printingMarks?: PrintingMarkMatch | null;
}

export interface CardTextMatchParams {
  gameKey: string;
  lang: string;
  matchAllLanguages: boolean;
  matchLanguages?: string[];
  embeddings: CardSearchEmbeddings;
  readout: OcrReadout;
  preferredSetCodes?: string[];
  printedPromo?: boolean | null;
  printedLanguageCode?: boolean | null;
  playPokemonStamp?: boolean | null;
  printingMarkGrids?: PrintingMarkScanGrids | null;
  refusesWhenOcrIsBusy?: boolean;
  clientOcrReadouts?: OcrRegionReadouts | null;
}

export interface CardTextMatchResult extends CardMatchSearchResult {
  ocr: OcrDiagnostics;
}

export interface OrientedCardMatch {
  embedding: number[];
  result: CardMatchSearchResult;
}

export interface LanguagePrintingRow extends Record<string, unknown> {
  card_id: string;
  data: unknown;
}

export interface LanguagePrintingsRow extends LanguagePrintingRow {
  source_card_id: string;
  language: string;
}

export interface LanguagePrintingRequest {
  cardId: string;
  language: string;
}
