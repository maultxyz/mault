import type { CARD_PRICE_AT_SCAN_KEYS, PlayingCard } from "@magic-vault/shared";
import type { AnyColumn, SQL } from "drizzle-orm";
import type {
  CARD_PRICE_COLUMNS,
  CARD_PRICE_DETAIL_KEYS,
} from "../constants/card-prices";

export type CardPriceKey = keyof typeof CARD_PRICE_COLUMNS;

export type CardPriceAtScanKey = (typeof CARD_PRICE_AT_SCAN_KEYS)[number];

export type CardPriceDetailKey = (typeof CARD_PRICE_DETAIL_KEYS)[number];

export type CardPriceDetails = Partial<Pick<PlayingCard, CardPriceDetailKey>>;

export interface StoredCardPrices {
  price: number | null;
  priceFoil: number | null;
  priceEur: number | null;
  priceEurFoil: number | null;
  priceCardKingdom: number | null;
  priceCardKingdomFoil: number | null;
  priceManapool: number | null;
  priceManapoolFoil: number | null;
  details: CardPriceDetails | null;
}

export interface CardPriceScope {
  gameKey: string;
  lang: string;
}

export interface CardPriceMoveColumns {
  gameKey: SQL;
  lang: SQL;
  cardId: SQL;
  isFoil: SQL;
  condition: SQL;
  mainPriceApplies: SQL;
}

export interface StoredPriceBasis extends Omit<StoredCardPrices, "details"> {
  rulesVersion: number | null;
  cardmarketProductId?: number | null;
}

export interface ScannedCardSqlColumns {
  savedPrices: Record<CardPriceAtScanKey, SQL | AnyColumn>;
  cardLang: SQL | AnyColumn;
  language: SQL | AnyColumn;
  isFoil: SQL | AnyColumn;
  foilType: SQL | AnyColumn;
  stamp: SQL | AnyColumn;
  condition: SQL | AnyColumn;
  cardId: SQL | AnyColumn;
  collectionId: SQL | AnyColumn;
}

export type CardFinishSqlColumns = Pick<ScannedCardSqlColumns, "isFoil" | "foilType" | "stamp" | "language">;

export interface CardPriceRefreshOptions {
  log: (msg: string) => void;
  onlyMissing: boolean;
  gameKeys?: string[];
}
