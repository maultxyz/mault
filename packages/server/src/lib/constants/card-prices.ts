import {
  CARD_PRICE_KEYS as SHARED_CARD_PRICE_KEYS,
  PRICE_SOURCE_DEFINITIONS,
  PRICE_SOURCES,
  type PriceSource,
} from "@magic-vault/shared";
import { sql, type AnyColumn, type SQL } from "drizzle-orm";
import { cardPriceColumnName } from "../../db/price-columns";
import { collectionCards } from "../../db/schema";
import type { CardPriceKey, ScannedCardSqlColumns } from "../interfaces/card-prices";

export const CARD_PRICE_KEYS: readonly CardPriceKey[] = SHARED_CARD_PRICE_KEYS;

export const CARD_PRICE_COLUMNS = Object.fromEntries(
  CARD_PRICE_KEYS.map((key) => [key, cardPriceColumnName(key)]),
) as Record<CardPriceKey, string>;

export const CARD_PRICE_DETAIL_KEYS = [
  "priceRange",
  "priceRangeFoil",
  "cardmarketPrice",
  "cardmarketPriceFoil",
  "cardKingdomPrice",
  "cardKingdomPriceFoil",
  "manapoolUrl",
  "finishPrices",
  "mainFoilTypes",
  "hasSeveralFoilTypes",
  "stampPrices",
  "priceByCondition",
  "priceFoilByCondition",
  "listingCountByCondition",
  "listingCountFoilByCondition",
  "foilOnlyFoilType",
] as const;

export const PRICE_SOURCES_FOR_ALL_LANGUAGES: PriceSource[] = PRICE_SOURCES.filter(
  (source) => PRICE_SOURCE_DEFINITIONS[source].pricesEveryLanguage,
);

export const ALL_LANGUAGES_PRICE_KEYS: readonly CardPriceKey[] = PRICE_SOURCES_FOR_ALL_LANGUAGES.flatMap((source) => [
  PRICE_SOURCE_DEFINITIONS[source].fields.price,
  PRICE_SOURCE_DEFINITIONS[source].fields.priceFoil,
]);

export const CARDMARKET_STAMP_PRICE_KEYS = [
  "priceEur",
  "priceEurFoil",
  "cardmarketPrice",
  "cardmarketPriceFoil",
] as const;

export const ALL_LANGUAGES_PRICE_DETAIL_KEYS = [
  "cardmarketPrice",
  "cardmarketPriceFoil",
  "mainFoilTypes",
  "hasSeveralFoilTypes",
  "foilOnlyFoilType",
] as const;

export const SAVED_CARD_PRICE_KEYS = [
  ...CARD_PRICE_KEYS,
  ...CARD_PRICE_DETAIL_KEYS.filter((key) => key !== "foilOnlyFoilType"),
] as const;

export const CARD_PRICE_RULES_VERSION = 7;

export const SHARE_LINK_HIDDEN_PRICE_KEYS: ReadonlySet<string> = new Set([
  ...Object.keys(CARD_PRICE_COLUMNS),
  ...CARD_PRICE_DETAIL_KEYS.filter((key) => key !== "foilOnlyFoilType"),
  "pricesAtScan",
  "acquisitionCost",
  "acquisitionCurrency",
  "sellPrice",
]);

export const SHARE_LINK_HIDDEN_SCAN_KEYS: ReadonlySet<string> = new Set([
  "scanImageUrl",
  "backScanImageUrl",
  "capturedImageUrl",
  "capturedBackImageUrl",
  "capturedImageKey",
  "capturedBackImageKey",
  "capturedImageDataUrl",
  "capturedBackImageDataUrl",
  "imageDataUrl",
]);

export const CARD_PRICE_REFRESH_BATCH_SIZE = 1000;
export const CARD_PRICE_REFRESH_PROGRESS_LOG_EVERY_BATCHES = 20;

function savedCardPriceSql(card: SQL, key: string): SQL {
  return sql`(CASE WHEN jsonb_typeof(${card} -> ${key}::text) = 'number' THEN (${card} ->> ${key}::text)::float8 END)`;
}

const SAVED_PRICE_GENERATED_COLUMNS: Partial<Record<CardPriceKey, AnyColumn>> = {
  price: collectionCards.cardSavedPrice,
  priceFoil: collectionCards.cardSavedPriceFoil,
  priceEur: collectionCards.cardSavedPriceEur,
  priceEurFoil: collectionCards.cardSavedPriceEurFoil,
  priceCardKingdom: collectionCards.cardSavedPriceCardKingdom,
  priceCardKingdomFoil: collectionCards.cardSavedPriceCardKingdomFoil,
};

function savedPricesOf(card: SQL, generatedColumn: (key: CardPriceKey, column: AnyColumn) => SQL | AnyColumn) {
  return Object.fromEntries(
    CARD_PRICE_KEYS.map((key) => {
      const column = SAVED_PRICE_GENERATED_COLUMNS[key];
      return [key, column ? generatedColumn(key, column) : savedCardPriceSql(card, key)];
    }),
  ) as Record<CardPriceKey, SQL | AnyColumn>;
}

export const COLLECTION_CARD_SQL_COLUMNS: ScannedCardSqlColumns = {
  savedPrices: savedPricesOf(sql`${collectionCards.card}`, (_key, column) => column),
  cardLang: collectionCards.cardLang,
  language: collectionCards.language,
  isFoil: collectionCards.isFoil,
  foilType: collectionCards.foilType,
  stamp: collectionCards.stamp,
  condition: collectionCards.condition,
  cardId: collectionCards.cardId,
  collectionId: collectionCards.collectionId,
};

function scannedCardSqlColumnsOfAlias(alias: string): ScannedCardSqlColumns {
  const column = (name: string) => sql.raw(`${alias}.${name}`);
  return {
    savedPrices: savedPricesOf(column("card"), (key) => column(`card_saved_${cardPriceColumnName(key)}`)),
    cardLang: column("card_lang"),
    language: column("language"),
    isFoil: column("is_foil"),
    foilType: column("foil_type"),
    stamp: column("stamp"),
    condition: column("condition"),
    cardId: column("card_id"),
    collectionId: column("collection_id"),
  };
}

export const CC_ALIAS_SQL_COLUMNS = scannedCardSqlColumnsOfAlias("cc");

export const STORED_SCANNED_PRICE_ALIAS = "stored_scanned_price";

export const INVENTORY_GROUP_ALIAS = "ig";

export const INVENTORY_PRICE_DETAIL_KEYS = [
  "finishPrices",
  "mainFoilTypes",
  "hasSeveralFoilTypes",
  "stampPrices",
  "priceByCondition",
  "priceFoilByCondition",
] as const;

export const INVENTORY_GROUP_SQL_COLUMNS = scannedCardSqlColumnsOfAlias(INVENTORY_GROUP_ALIAS);

export const STATS_CARD_ROW_ALIAS = "stats_row";

export const STATS_CARD_ROW_SQL_COLUMNS = scannedCardSqlColumnsOfAlias(STATS_CARD_ROW_ALIAS);

export const INVENTORY_GROUP_KEY_COLUMNS = [
  "collection_id",
  "card_id",
  "card_lang",
  "is_foil",
  "foil_type",
  "stamp",
  "condition",
  "language",
] as const;
