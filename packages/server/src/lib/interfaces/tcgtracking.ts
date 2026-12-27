import type { PlayingCard } from "@magic-vault/shared";
import type { CardmarketProduct } from "./cardmarket";
import type { SyncSourceCard } from "./card-search";
import type { TcgtrackingTokenPairing } from "./token-pairings";

export interface TcgtrackingSet {
  id: number;
  name: string;
  abbreviation: string | null;
  product_count: number;
  published_on: string | null;
  products_modified?: string | null;
  pricing_modified?: string | null;
  skus_modified?: string | null;
  sku_count?: number | null;
}

export interface TcgtrackingProduct {
  id: number;
  name: string;
  number: string | null;
  rarity: string | null;
  ext_data: Record<string, unknown> | null;
  image_url: string | null;
  scryfall_id?: string | null;
  cardmarket_id?: number | null;
}

export interface TcgtrackingProductLookup {
  success: boolean;
  product: {
    category_id: number;
    group_id: number;
    set_name: string;
    set_abbr: string | null;
    set_released: string | null;
  };
}

export interface TcgtrackingCatalogSet {
  id: number;
  name: string;
  abbreviation: string | null;
  published_on?: string | null;
}

export interface TcgtrackingCatalogEntry {
  product: TcgtrackingProduct;
  set: TcgtrackingCatalogSet;
}

export interface TcgtrackingFallbackData {
  source: "tcgtracking";
  product: TcgtrackingProduct;
  tcgtrackingSet?: TcgtrackingCatalogSet;
  primarySetCode?: string;
  primarySetName?: string;
  supersededByCardId?: string;
  [primaryShapedField: string]: unknown;
}

export interface TcgtrackingFinishProduct {
  foilType: string;
  productId: number;
}

export interface TcgtrackingSetAlignment {
  setCode: string;
  sharedCount: number;
}

export interface TcgtrackingGroupAlignment extends TcgtrackingSetAlignment {
  groupId: number;
}

export interface TcgtrackingPrimarySet {
  code: string;
  name?: string;
}

export interface TcgtrackingPrimaryShapedFieldsInput {
  name: string;
  collectorNumber: string;
  product: TcgtrackingProduct;
  ext: Record<string, unknown>;
  setCode: string;
  tcgtrackingSetName: string;
  primarySetName?: string;
  sameNamePrimaryCard?: TcgtrackingSameNamePrimaryCard;
}

export interface TcgtrackingSameNamePrimaryCard {
  name: string;
  data: Record<string, unknown>;
}

export type TcgtrackingNumbering = "global" | "per-set";

export interface TcgtrackingGameConfig {
  numbering: TcgtrackingNumbering;
  fallbacks?: boolean;
  numberKeyOf?(card: PlayingCard): string | null;
  isBasePrinting?(card: PlayingCard): boolean;
  productMatchesParallelPrinting?(
    card: PlayingCard,
    product: TcgtrackingProduct,
  ): boolean;
  primaryCardIdOf?(product: TcgtrackingProduct): string | null;
  mainProductOf?(products: TcgtrackingProduct[]): TcgtrackingProduct | null;
  prefersPrimaryProductId?: boolean;
  severalCardsShareOneProduct?: boolean;
  linksCardmarketProducts?: boolean;
  checksCardmarketProductNames?: boolean;
  abbreviatedNameKeyOf?(nameKey: string): string;
  comparableProductName?(name: string): string;
  storedNameOf?(productName: string): string;
  colorIdentityOf?(colors: string[]): string[];
  primaryShapedFieldsOf?(
    input: TcgtrackingPrimaryShapedFieldsInput,
  ): Record<string, unknown>;
  normalizesFallbackThroughPrimaryAdapter?: boolean;
  fallbacksBorrowSameNamePrimaryCard?: boolean;
  productNumberKeyOf?(
    product: TcgtrackingProduct,
    setProducts: TcgtrackingProduct[],
    set: TcgtrackingCatalogSet,
  ): string | null;
  finishProductsOf?(
    product: TcgtrackingProduct,
    setProducts: TcgtrackingProduct[],
  ): TcgtrackingFinishProduct[];
  alignsSetsByName?: boolean;
  fallbacksForEveryPrinting?: boolean;
  isNonCardProduct?(product: TcgtrackingProduct): boolean;
  sourcePrintingIdOf?(card: PlayingCard): string | null;
  tokenPairingsOf?(
    cards: SyncSourceCard[],
    catalog: TcgtrackingCatalogEntry[],
    loadCardmarketProducts: () => Promise<CardmarketProduct[]>,
  ): Promise<Map<string, TcgtrackingTokenPairing[]>>;
}

export interface TcgtrackingPrimaryCard {
  id: string;
  card: Pick<PlayingCard, "set" | "setName">;
  productId: number | null;
  isBasePrinting: boolean;
  numberKey: string | null;
  nameKey: string;
  baseNameKey: string;
  variantProductIds: number[];
  sourceCardmarketProductId: number | null;
  sourcePrintingId: string | null;
}

export interface TcgtrackingLinkData {
  tcgtrackingProductId?: number;
  tcgtrackingFinishProducts?: TcgtrackingFinishProduct[];
  tcgtrackingRefusedProductIds?: number[];
  tcgtrackingCardmarketId?: number;
  tcgtrackingTokenPairings?: TcgtrackingTokenPairing[];
  supersededByCardId?: string;
}

export interface TcgtrackingStoredLink {
  supersededByCardId?: string;
  productId: number | null;
  refusedProductIds: number[];
  cardmarketProductId?: number;
  tokenPairings?: TcgtrackingTokenPairing[];
}

export interface TcgtrackingSkuEntry {
  cnd: string;
  var: string;
  lng: string;
  mkt?: number | null;
  low?: number | null;
  cnt?: number | null;
}

export interface TcgtrackingSetSkusResponse {
  products: Record<string, Record<string, TcgtrackingSkuEntry>>;
}

export interface TcgtrackingSku {
  skuId: string;
  condition: string;
  variant: string;
  language: string;
  marketPrice: number | null;
  listingCount: number | null;
}

export interface TcgplayerSkuSyncResult {
  skipped: boolean;
  sets: number;
  skuRows: number;
  failedSets: number;
  changedCategoryIds: number[];
}

export interface TcgtrackingPricePoint {
  low?: number | null;
  market?: number | null;
}

export interface TcgtrackingSetPricingResponse {
  prices: Record<string, { tcg?: Record<string, TcgtrackingPricePoint> | [] }>;
}

export interface TcgtrackingProductPrice {
  productId: number;
  subType: string;
  lowPrice: number | null;
  marketPrice: number | null;
}

export interface TcgtrackingSetPricing {
  productIds: number[];
  prices: TcgtrackingProductPrice[];
}

export interface TcgplayerPriceSyncResult {
  skipped: boolean;
  prices: number;
  products: number;
  failedSets: number;
  changedCategoryIds: number[];
}

export interface TcgtrackingCatalogSyncSourceOptions {
  gameKey: string;
  label: string;
  gameName: string;
  defaultUrl: string;
  languages: string[];
  categoryId: number;
  cardmarketGameIdForNameChecks?: number;
  cardName: (entry: TcgtrackingCatalogEntry) => string;
  setCode: (entry: TcgtrackingCatalogEntry) => string;
}
