import type { CardCondition, CardmarketCondition, OrgPricing } from "./card-condition.interface";
import type { FieldMeta } from "./sort-bins.interface";
import type { PlayingCardWithDistance } from "./card.interface";
import type { MarketplaceKey } from "./marketplaces.interface";
import type { PriceSource } from "./price-source.interface";
import type { ScannedCard } from "./scanner.interface";

export interface TcgplayerProductDetails {
  name: string;
  setName: string | null;
  number: string | null;
  rarity: string | null;
}

export interface TcgplayerSkuMatch {
  productId: string;
  variant: string | null;
  skuId: string | null;
  marketPrice: number | null;
  product: TcgplayerProductDetails | null;
}

export interface ExportContext {
  isMtg: boolean;
  fieldDefinitions: FieldMeta[];
  gameKey?: string;
  gameName?: string;
  tcgplayerSkusByEntryKey?: Record<string, TcgplayerSkuMatch>;
  pricing?: OrgPricing;
  listingPricesByEntryKey?: Record<string, number>;
  addsNoCopies?: boolean;
  writesCardmarketConditions?: boolean;
}

export interface GroupedEntry {
  card: PlayingCardWithDistance;
  quantity: number;
  isFoil: boolean;
  foilType?: string;
  stamp?: string;
  condition: CardCondition;
  cardmarketCondition: CardmarketCondition;
  language: string;
  binNumber?: number;
  storageStack?: string;
}

export interface ExportProductMatch {
  source: PriceSource;
  productId: (entry: GroupedEntry, ctx: ExportContext) => string;
}

export interface UnmatchedExportCard {
  name: string;
  setName: string;
  number: string;
  condition: string;
  finish: string;
  language: string;
  quantity: number;
}

export interface CardExportFile {
  csv: string;
  unmatchedCards: UnmatchedExportCard[];
}

export interface ScanPileExportFile extends CardExportFile {
  missingCardCount: number;
}

export type GroupBy = "card" | "card-foil";

export type ExportableCard = Pick<ScannedCard, "card" | "isFoil" | "foilType" | "stamp" | "condition" | "language"> &
  Partial<Pick<ScannedCard, "cardmarketCondition" | "scannedAt" | "binNumber" | "storageLocation">>;

export interface ExportAdapter {
  key: string;
  label: string;
  filenameSlug: string;
  groupBy: GroupBy;
  games: "all" | string[];
  marketplace?: MarketplaceKey;
  usesTcgplayerSkus?: boolean;
  productMatch?: ExportProductMatch;
  listingPriceCurrency?: string;
  exportsEachCopyInScanOrder?: boolean;
  splitsRowsByStorageStack?: boolean;
  rowKey?: (entry: GroupedEntry, ctx: ExportContext) => string;
  headers: (ctx: ExportContext) => string[];
  row: (entry: GroupedEntry, ctx: ExportContext, rowIndex: number) => string[];
}
