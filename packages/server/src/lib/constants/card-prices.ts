import type { PriceSource } from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import { collectionCards } from "../../db/schema";
import type { ScannedCardSqlColumns } from "../interfaces/card-prices";

export const CARD_PRICE_COLUMNS = {
  price: "price",
  priceFoil: "price_foil",
  priceEur: "price_eur",
  priceEurFoil: "price_eur_foil",
  priceCardKingdom: "price_card_kingdom",
  priceCardKingdomFoil: "price_card_kingdom_foil",
  priceManapool: "price_manapool",
  priceManapoolFoil: "price_manapool_foil",
} as const;

export const CARD_PRICE_KEYS = Object.keys(CARD_PRICE_COLUMNS) as (keyof typeof CARD_PRICE_COLUMNS)[];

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

export const PRICE_SOURCE_FOR_ALL_LANGUAGES: PriceSource = "cardmarket";

export const ALL_LANGUAGES_PRICE_KEYS = ["priceEur", "priceEurFoil"] as const;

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

export const COLLECTION_CARD_SQL_COLUMNS: ScannedCardSqlColumns = {
  savedPrices: {
    price: collectionCards.cardSavedPrice,
    priceFoil: collectionCards.cardSavedPriceFoil,
    priceEur: collectionCards.cardSavedPriceEur,
    priceEurFoil: collectionCards.cardSavedPriceEurFoil,
    priceCardKingdom: collectionCards.cardSavedPriceCardKingdom,
    priceCardKingdomFoil: collectionCards.cardSavedPriceCardKingdomFoil,
    priceManapool: savedCardPriceSql(sql`${collectionCards.card}`, "priceManapool"),
    priceManapoolFoil: savedCardPriceSql(sql`${collectionCards.card}`, "priceManapoolFoil"),
  },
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
    savedPrices: {
      price: column("card_saved_price"),
      priceFoil: column("card_saved_price_foil"),
      priceEur: column("card_saved_price_eur"),
      priceEurFoil: column("card_saved_price_eur_foil"),
      priceCardKingdom: column("card_saved_price_card_kingdom"),
      priceCardKingdomFoil: column("card_saved_price_card_kingdom_foil"),
      priceManapool: savedCardPriceSql(column("card"), "priceManapool"),
      priceManapoolFoil: savedCardPriceSql(column("card"), "priceManapoolFoil"),
    },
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
