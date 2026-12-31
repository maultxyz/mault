import type { SearchNoMatchReason } from "./api.interface";
import type { CardCondition } from "./card-condition.interface";
import type { PriceSource } from "./price-source.interface";

export type SourceCard = object;

export interface PlayingCardImage {
  small: string;
  normal: string;
}

export interface PlayingCardPriceRange {
  low: number | null;
  market: number | null;
}

export interface PlayingCardCardmarketPrice {
  productId?: number;
  low: number | null;
  trend: number | null;
  avg: number | null;
  avg7: number | null;
  avg30: number | null;
}

export interface PlayingCardCardKingdomPrice {
  productId?: number;
  retail: number | null;
  buylist: number | null;
  isBuying?: boolean;
  inStock: number | null;
  url: string | null;
}

export type CardConditionPrices = Partial<Record<CardCondition, number>>;

export type CardConditionListingCounts = Partial<Record<CardCondition, number>>;

export type CardPurchaseLinks = Partial<Record<PriceSource, string>>;

export type CardPricesAtScan = Partial<
  Pick<
    PlayingCard,
    | "price"
    | "priceFoil"
    | "priceEur"
    | "priceEurFoil"
    | "priceCardKingdom"
    | "priceCardKingdomFoil"
    | "priceManapool"
    | "priceManapoolFoil"
  >
>;

export type CardFinishPrices = Partial<
  Pick<
    PlayingCard,
    | "priceFoil"
    | "priceEurFoil"
    | "priceCardKingdomFoil"
    | "priceManapoolFoil"
    | "priceFoilByCondition"
    | "listingCountFoilByCondition"
  >
> & { lowPriceFoil?: number | null; isLowestListingFoil?: boolean };

export type CardFoilTypeCoverage = Partial<
  Pick<PlayingCard, "mainFoilTypes" | "hasSeveralFoilTypes">
>;

export interface TokenBack {
  name: string;
  tcgplayerProductId: number;
  cardmarketProductId?: number;
  image?: PlayingCardImage;
}

export interface TokenBackLabelParts {
  name: string;
  number: string | null;
  detail: string | null;
}

export type CardStampPrices = Partial<
  Pick<
    PlayingCard,
    | "price"
    | "priceFoil"
    | "priceByCondition"
    | "priceFoilByCondition"
    | "listingCountByCondition"
    | "listingCountFoilByCondition"
    | "priceEur"
    | "priceEurFoil"
    | "cardmarketPrice"
    | "cardmarketPriceFoil"
    | "priceManapool"
    | "priceManapoolFoil"
    | "manapoolUrl"
  >
> & {
  lowPrice?: number | null;
  lowPriceFoil?: number | null;
  isLowestListing?: boolean;
  isLowestListingFoil?: boolean;
};

export interface CardFinish {
  isFoil?: boolean | null;
  foilType?: string | null;
  stamp?: string | null;
}

export interface ScanFinishChoices {
  allowsNonFoil: boolean;
  foilTypes: string[];
}

export interface PlayingCard {
  id: string;
  name: string;
  image: PlayingCardImage | null;
  backImage?: PlayingCardImage | null;
  set: string;
  setName: string;
  collectorNumber: string;
  rarity: string;
  typeLine: string;
  text?: string;
  manaCost?: string;
  power?: string;
  toughness?: string;
  colorIdentity: string[];
  artist?: string;
  price: number | null;
  priceFoil: number | null;
  priceRange?: PlayingCardPriceRange;
  priceRangeFoil?: PlayingCardPriceRange;
  priceByCondition?: CardConditionPrices;
  priceFoilByCondition?: CardConditionPrices;
  listingCountByCondition?: CardConditionListingCounts;
  listingCountFoilByCondition?: CardConditionListingCounts;
  priceEur?: number | null;
  priceEurFoil?: number | null;
  cardmarketPrice?: PlayingCardCardmarketPrice;
  cardmarketPriceFoil?: PlayingCardCardmarketPrice;
  priceCardKingdom?: number | null;
  priceCardKingdomFoil?: number | null;
  cardKingdomPrice?: PlayingCardCardKingdomPrice;
  cardKingdomPriceFoil?: PlayingCardCardKingdomPrice;
  priceManapool?: number | null;
  priceManapoolFoil?: number | null;
  manapoolUrl?: string;
  pricesAtScan?: CardPricesAtScan;
  foilTypes?: string[];
  foilOnlyFoilType?: string;
  hasNoFoilPrinting?: boolean;
  finishPrices?: Record<string, CardFinishPrices>;
  mainFoilTypes?: string[];
  hasSeveralFoilTypes?: boolean;
  stamps?: string[];
  tokenBacks?: TokenBack[];
  stampPrices?: Record<string, CardStampPrices>;
  purchaseLinks?: CardPurchaseLinks;
  sourceUrl?: string;
  tcgplayerId?: string;
  isFallbackData?: boolean;
  isMissingFromCatalog?: boolean;
  cmc?: number;
  lang?: string;
  gameKey?: string;
  raw?: unknown;
}

export interface CardSearchPage {
  cards: PlayingCard[];
  nextOffset: number | null;
}

export type CardSearchScope = { collectionGuid: string } | { gameKey: string };

export interface PlayingCardWithDistance extends PlayingCard {
  distance: number;
  confidence?: number;
}

export interface PrintingScoreHit {
  id: string;
  name: string;
  set: string;
  collectorNumber: string;
  image: PlayingCardImage | null;
  distance: number;
}

export type PrintingScoreVerdict = "accept" | "other_card" | SearchNoMatchReason;

export interface PrintingScoreResult {
  success: true;
  found: boolean;
  distanceThreshold: number;
  verdict: PrintingScoreVerdict;
  card: PrintingScoreHit | null;
  nearest: PrintingScoreHit | null;
}

export interface CardSetOption {
  code: string;
  name: string;
  cardCount: number;
}

export interface SetPrintingOption {
  id: string;
  name: string;
  collectorNumber: string;
}
