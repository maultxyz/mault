import type { CARD_PRICE_AT_SCAN_KEYS, PlayingCard } from "@magic-vault/shared";
import type { AnyColumn, SQL } from "drizzle-orm";
import type { CARD_PRICE_DETAIL_KEYS } from "../constants/card-prices";

export type CardPriceKey = (typeof CARD_PRICE_AT_SCAN_KEYS)[number];

export type CardPriceAtScanKey = (typeof CARD_PRICE_AT_SCAN_KEYS)[number];

export type CardPriceDetailKey = (typeof CARD_PRICE_DETAIL_KEYS)[number];

export type CardPriceDetails = Partial<Pick<PlayingCard, CardPriceDetailKey>>;

export type CardPriceValues = Record<CardPriceKey, number | null>;

export interface StoredCardPrices extends CardPriceValues {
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
