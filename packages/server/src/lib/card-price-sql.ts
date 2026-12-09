import {
  CARD_CONDITIONS,
  CARD_PRICE_AT_SCAN_KEYS,
  conditionFactor,
  PRICE_SOURCE_FIELDS,
  type ConditionMultipliers,
  type OrgPricing,
} from "@magic-vault/shared";
import { sql, type AnyColumn, type SQL } from "drizzle-orm";
import {
  cardPrices,
  collectionCards,
  collections,
  games,
} from "../db/schema";
import {
  CARD_PRICE_COLUMNS,
  COLLECTION_CARD_SQL_COLUMNS,
  INVENTORY_PRICE_DETAIL_KEYS,
  STORED_SCANNED_PRICE_ALIAS,
} from "./constants/card-prices";
import type {
  CardPriceDetails,
  CardPriceKey,
  CardPriceMoveColumns,
  ScannedCardSqlColumns,
} from "./interfaces/card-prices";
import type { CatalogJoinScope } from "./interfaces/saved-cards";

function storedCardPriceSelect(cols: ScannedCardSqlColumns, select: SQL): SQL {
  return sql`(
    SELECT ${select}
    FROM card_prices cp
    JOIN collections pc ON pc.id = ${cols.collectionId}
    JOIN games pg ON pg.id = pc.game_id
    WHERE cp.game_key = pg.key AND cp.lang = COALESCE(${cols.cardLang}, pc.lang) AND cp.card_id = ${cols.cardId}
  )`;
}

export function storedCardPriceDetailsSql(
  cols: ScannedCardSqlColumns = COLLECTION_CARD_SQL_COLUMNS,
): SQL<CardPriceDetails | null> {
  return sql<CardPriceDetails | null>`${storedCardPriceSelect(cols, sql`cp.details`)}`;
}

export function storedCardPriceSql(
  key: CardPriceKey,
  cols: ScannedCardSqlColumns = COLLECTION_CARD_SQL_COLUMNS,
): SQL<number | null> {
  return sql<
    number | null
  >`${storedCardPriceSelect(cols, sql.raw(`cp.${CARD_PRICE_COLUMNS[key]}`))}`;
}

function savedCardPriceSql(
  key: CardPriceKey,
  cols: ScannedCardSqlColumns,
): SQL {
  return sql`${cols.savedPrices[key]}`;
}

export function cardPriceValueSql(
  key: CardPriceKey,
  cols: ScannedCardSqlColumns = COLLECTION_CARD_SQL_COLUMNS,
): SQL<number | null> {
  return sql<
    number | null
  >`COALESCE(${storedCardPriceSql(key, cols)}, ${savedCardPriceSql(key, cols)})`;
}

export function conditionFactorSql(
  condition: SQL | AnyColumn,
  multipliers: ConditionMultipliers,
): SQL<number> {
  const cases = CARD_CONDITIONS.map(
    (c) =>
      sql`WHEN ${c}::text THEN ${conditionFactor(c, multipliers)}::float8`,
  );
  return sql<number>`(CASE ${condition} ${sql.join(cases, sql` `)} ELSE 1::float8 END)`;
}

function finishPriceSql(details: SQL, cols: ScannedCardSqlColumns, key: CardPriceKey): SQL {
  return sql`(${details} -> 'finishPrices' -> ${cols.foilType} ->> ${key}::text)::float8`;
}

function stampPriceSql(details: SQL, cols: ScannedCardSqlColumns, key: CardPriceKey): SQL {
  return sql`(${details} -> 'stampPrices' -> ${cols.stamp} ->> ${key}::text)::float8`;
}

function scannedPriceFrom(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  stored: (key: CardPriceKey) => SQL,
  storedFinish: (key: CardPriceKey) => SQL,
  storedStamp: (key: CardPriceKey) => SQL,
): SQL<number | null> {
  const fields = PRICE_SOURCE_FIELDS[pricing.source];
  const value = (key: CardPriceKey) =>
    sql`COALESCE(${stored(key)}, ${savedCardPriceSql(key, cols)})`;
  const foilValue = sql`COALESCE(${storedFinish(fields.priceFoil)}, ${value(fields.priceFoil)})`;
  const stampValue =
    pricing.source === "tcgplayer"
      ? sql`CASE WHEN ${cols.stamp} IS NOT NULL THEN (CASE WHEN ${cols.isFoil} THEN ${storedStamp(fields.priceFoil)} ELSE ${storedStamp(fields.price)} END) END, `
      : sql``;
  return sql<
    number | null
  >`(COALESCE(${stampValue}CASE WHEN ${cols.isFoil} THEN ${foilValue} END, ${value(fields.price)}) * ${conditionFactorSql(cols.condition, pricing.conditionMultipliers)})`;
}

export function storedPricesOfCardKeysSql(cardKeysCteName: string): SQL {
  const priceColumns = Object.values(CARD_PRICE_COLUMNS).map((column) => `cp.${column}`).join(", ");
  const detailPairs = INVENTORY_PRICE_DETAIL_KEYS.map((key) => `'${key}', cp.details -> '${key}'`).join(", ");
  return sql.raw(`SELECT stored_price.*
      FROM ${cardKeysCteName} k
      CROSS JOIN LATERAL (
        SELECT cp.game_key, cp.lang, cp.card_id, ${priceColumns},
          CASE WHEN k.needs_price_details THEN jsonb_build_object(${detailPairs}) END AS details
        FROM card_prices cp
        WHERE cp.game_key = k.game_key AND cp.lang = k.lang AND cp.card_id = k.card_id
        OFFSET 0
      ) stored_price`);
}

export function scannedCardPriceSql(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns = COLLECTION_CARD_SQL_COLUMNS,
): SQL<number | null> {
  return sql<number | null>`(
    SELECT ${joinedScannedCardPriceSql(pricing, cols, STORED_SCANNED_PRICE_ALIAS)}
    FROM (SELECT 1) AS stored_scanned_price_anchor
    LEFT JOIN LATERAL ${storedCardPriceSelect(cols, sql`cp.*`)} AS ${sql.raw(STORED_SCANNED_PRICE_ALIAS)} ON true
  )`;
}

export function joinedScannedCardPriceSql(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  cardPricesAlias: string,
): SQL<number | null> {
  return scannedPriceFrom(
    pricing,
    cols,
    (key) => sql.raw(`${cardPricesAlias}.${CARD_PRICE_COLUMNS[key]}`),
    (key) => finishPriceSql(sql.raw(`${cardPricesAlias}.details`), cols, key),
    (key) => stampPriceSql(sql.raw(`${cardPricesAlias}.details`), cols, key),
  );
}

export function collectionCardPriceSql(
  pricing: OrgPricing,
): SQL<number | null> {
  return joinedScannedCardPriceSql(
    pricing,
    COLLECTION_CARD_SQL_COLUMNS,
    "card_prices",
  );
}

export function collectionCardPricesJoinOn(): SQL {
  return sql`${cardPrices.gameKey} = ${games.key} AND ${cardPrices.lang} = COALESCE(${collectionCards.cardLang}, ${collections.lang}) AND ${cardPrices.cardId} = ${collectionCards.cardId}`;
}

export function cardPricesJoinSql(
  cardPricesAlias: string,
  { gameKey, lang }: CatalogJoinScope,
  { cardId, cardLang }: Pick<ScannedCardSqlColumns, "cardId" | "cardLang">,
  cardPricesRelation = "card_prices",
): SQL {
  const cp = sql.raw(cardPricesAlias);
  return sql`LEFT JOIN ${sql.raw(cardPricesRelation)} ${cp} ON ${cp}.game_key = ${gameKey} AND ${cp}.lang = COALESCE(${cardLang}, ${lang}) AND ${cp}.card_id = ${cardId}`;
}

export function joinedCardPricesJsonSql(cardPricesAlias = "cp"): SQL {
  const cp = sql.raw(cardPricesAlias);
  return sql`jsonb_strip_nulls(jsonb_build_object(
      'price', ${cp}.price,
      'priceFoil', ${cp}.price_foil,
      'priceEur', ${cp}.price_eur,
      'priceEurFoil', ${cp}.price_eur_foil,
      'priceCardKingdom', ${cp}.price_card_kingdom,
      'priceCardKingdomFoil', ${cp}.price_card_kingdom_foil
    ) || COALESCE(${cp}.details, '{}'::jsonb))`;
}

function cardPricesAtScanJsonSql(savedCard: SQL): SQL {
  const pairs = CARD_PRICE_AT_SCAN_KEYS.map(
    (key) =>
      sql`${key}::text, CASE WHEN jsonb_typeof(${savedCard} -> ${key}::text) = 'number' THEN ${savedCard} -> ${key}::text END`,
  );
  return sql`jsonb_build_object('pricesAtScan', jsonb_strip_nulls(jsonb_build_object(${sql.join(pairs, sql`, `)})))`;
}

export function cardWithStoredPricesSql(
  card: SQL,
  cols: ScannedCardSqlColumns = COLLECTION_CARD_SQL_COLUMNS,
): SQL {
  const prices = storedCardPriceSelect(cols, joinedCardPricesJsonSql());
  return sql`(${card} || ${cardPricesAtScanJsonSql(card)} || COALESCE(${prices}, '{}'::jsonb))`;
}

export function joinedScannedCardPriceRiseSql(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  cardPricesAlias: string,
): SQL<number | null> {
  const noPrice = () => sql`NULL::float8`;
  const currentPrice = scannedPriceFrom(
    pricing,
    cols,
    (key) => sql.raw(`${cardPricesAlias}.${CARD_PRICE_COLUMNS[key]}`),
    noPrice,
    noPrice,
  );
  const priceAtScan = scannedPriceFrom(pricing, cols, noPrice, noPrice, noPrice);
  return sql<number | null>`(${currentPrice} - ${priceAtScan})`;
}

export function joinedScannedCardPriceChangeRatioSql(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  cardPricesAlias: string,
): SQL<number | null> {
  const noPrice = () => sql`NULL::float8`;
  const currentPrice = scannedPriceFrom(
    pricing,
    cols,
    (key) => sql.raw(`${cardPricesAlias}.${CARD_PRICE_COLUMNS[key]}`),
    noPrice,
    noPrice,
  );
  const priceAtScan = scannedPriceFrom(pricing, cols, noPrice, noPrice, noPrice);
  return sql<number | null>`(CASE WHEN ${priceAtScan} > 0 THEN (${currentPrice} - ${priceAtScan}) / ${priceAtScan} END)`;
}

export function joinedScannedCardPriceChangeAmountSql(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  cardPricesAlias: string,
): SQL<number | null> {
  const noPrice = () => sql`NULL::float8`;
  const priceAtScan = scannedPriceFrom(pricing, cols, noPrice, noPrice, noPrice);
  return sql<number | null>`(CASE WHEN ${priceAtScan} > 0 THEN ${joinedScannedCardPriceRiseSql(pricing, cols, cardPricesAlias)} END)`;
}

export function collectionCardPriceRiseSql(pricing: OrgPricing): SQL<number | null> {
  return joinedScannedCardPriceRiseSql(pricing, COLLECTION_CARD_SQL_COLUMNS, "card_prices");
}

function cardPriceHistoryValueSql(
  card: Pick<CardPriceMoveColumns, "gameKey" | "lang" | "cardId">,
  key: CardPriceKey,
  dayCondition: SQL,
): SQL<number | null> {
  return sql<number | null>`(
    SELECT ${sql.raw(`h.${CARD_PRICE_COLUMNS[key]}_cents`)}::float8 / 100
    FROM card_price_history h
    WHERE h.game_key = ${card.gameKey}
      AND h.lang = ${card.lang}
      AND h.card_id = ${card.cardId}
      AND ${dayCondition}
    ORDER BY h.day DESC
    LIMIT 1
  )`;
}

export function cardSourcePriceDaysAgoSql(
  pricing: OrgPricing,
  card: Pick<CardPriceMoveColumns, "gameKey" | "lang" | "cardId" | "isFoil">,
  days: number,
): SQL<number | null> {
  const fields = PRICE_SOURCE_FIELDS[pricing.source];
  const dayCondition = sql`h.day <= current_date - ${days}::int`;
  return sql<number | null>`(CASE WHEN ${card.isFoil}
    THEN ${cardPriceHistoryValueSql(card, fields.priceFoil, dayCondition)}
    ELSE ${cardPriceHistoryValueSql(card, fields.price, dayCondition)}
  END)`;
}

export function hasCurrentFoilPriceSql(pricing: OrgPricing, cardPricesAlias: string): SQL<boolean> {
  const currentFoilPrice = sql.raw(`${cardPricesAlias}.${CARD_PRICE_COLUMNS[PRICE_SOURCE_FIELDS[pricing.source].priceFoil]}`);
  return sql<boolean>`(${currentFoilPrice} IS NOT NULL)`;
}

export function collectionCardPriceMoveColumns(pricing: OrgPricing): CardPriceMoveColumns {
  return {
    gameKey: sql`card_prices.game_key`,
    lang: sql`card_prices.lang`,
    cardId: sql`card_prices.card_id`,
    isFoil: sql`${collectionCards.isFoil}`,
    condition: sql`${collectionCards.condition}`,
    hasCurrentFoilPrice: hasCurrentFoilPriceSql(pricing, "card_prices"),
  };
}

export function recentCardPriceHistorySql(
  pricing: OrgPricing,
  card: Pick<CardPriceMoveColumns, "gameKey" | "lang" | "cardId">,
  today: string,
): SQL {
  const fields = PRICE_SOURCE_FIELDS[pricing.source];
  const centsColumn = (key: CardPriceKey) => sql.raw(`recent_days.${CARD_PRICE_COLUMNS[key]}_cents`);
  const valueOnRecentDay = (key: CardPriceKey, position: 1 | 2) =>
    sql`((array_agg(${centsColumn(key)} ORDER BY recent_days.day DESC))[${sql.raw(String(position))}])::float8 / 100`;
  return sql`(
    SELECT max(recent_days.day) AS last_price_day,
      ${valueOnRecentDay(fields.price, 1)} AS price_on_last_day,
      ${valueOnRecentDay(fields.price, 2)} AS price_before_last_day,
      ${valueOnRecentDay(fields.priceFoil, 1)} AS foil_price_on_last_day,
      ${valueOnRecentDay(fields.priceFoil, 2)} AS foil_price_before_last_day
    FROM (
      SELECT h.*
      FROM card_price_history h
      WHERE h.game_key = ${card.gameKey}
        AND h.lang = ${card.lang}
        AND h.card_id = ${card.cardId}
        AND h.day <= ${today}::date
      ORDER BY h.day DESC
      LIMIT 2
    ) recent_days
  )`;
}

export function recentCardPriceMoveSql(
  pricing: OrgPricing,
  card: Pick<CardPriceMoveColumns, "isFoil" | "condition" | "hasCurrentFoilPrice">,
  recentHistoryAlias: string,
): SQL<number | null> {
  const recent = (column: string) => sql.raw(`${recentHistoryAlias}.${column}`);
  return sql<number | null>`(
    CASE WHEN ${card.isFoil} AND ${card.hasCurrentFoilPrice}
      THEN ${recent("foil_price_on_last_day")} - ${recent("foil_price_before_last_day")}
      ELSE ${recent("price_on_last_day")} - ${recent("price_before_last_day")}
    END * ${conditionFactorSql(card.condition, pricing.conditionMultipliers)}
  )`;
}

export function cardPriceMoveOnDaySql(
  pricing: OrgPricing,
  card: CardPriceMoveColumns,
  day: SQL,
): SQL<number | null> {
  const fields = PRICE_SOURCE_FIELDS[pricing.source];
  const moveOf = (key: CardPriceKey) =>
    sql`(${cardPriceHistoryValueSql(card, key, sql`h.day = ${day}`)} - ${cardPriceHistoryValueSql(card, key, sql`h.day < ${day}`)})`;
  return sql<number | null>`(
    CASE WHEN ${card.isFoil} AND ${card.hasCurrentFoilPrice}
      THEN ${moveOf(fields.priceFoil)}
      ELSE ${moveOf(fields.price)}
    END * ${conditionFactorSql(card.condition, pricing.conditionMultipliers)}
  )`;
}
