import {
  CARD_CONDITIONS,
  CARD_PRICE_AT_SCAN_KEYS,
  conditionFactor,
  DEFAULT_CARD_CONDITION,
  FOIL_FINISH_LABEL,
  PRICE_SOURCE_FIELDS,
  type ConditionMultipliers,
  type OrgPricing,
  type PriceSource,
} from "@magic-vault/shared";
import { sql, type AnyColumn, type SQL } from "drizzle-orm";
import {
  cardPrices,
  collectionCards,
  collections,
  games,
} from "../db/schema";
import {
  ALL_LANGUAGES_PRICE_DETAIL_KEYS,
  ALL_LANGUAGES_PRICE_KEYS,
  CARDMARKET_STAMP_PRICE_KEYS,
  CARD_PRICE_COLUMNS,
  COLLECTION_CARD_SQL_COLUMNS,
  INVENTORY_PRICE_DETAIL_KEYS,
  PRICE_SOURCE_FOR_ALL_LANGUAGES,
  SAVED_CARD_PRICE_KEYS,
  STORED_SCANNED_PRICE_ALIAS,
} from "./constants/card-prices";
import type {
  CardFinishSqlColumns,
  CardPriceAtScanKey,
  CardPriceKey,
  CardPriceMoveColumns,
  ScannedCardSqlColumns,
} from "./interfaces/card-prices";
import type { CatalogJoinScope } from "./interfaces/saved-cards";
import { pgTextArray } from "./sql-arrays";

function isCardPriceAtScanKey(key: CardPriceKey): key is CardPriceAtScanKey {
  return (CARD_PRICE_AT_SCAN_KEYS as readonly string[]).includes(key);
}

function storedCardPriceSelect(cols: ScannedCardSqlColumns, select: SQL): SQL {
  return sql`(
    SELECT ${select}
    FROM card_prices cp
    JOIN collections pc ON pc.id = ${cols.collectionId}
    JOIN games pg ON pg.id = pc.game_id
    WHERE cp.game_key = pg.key AND cp.lang = COALESCE(${cols.cardLang}, pc.lang) AND cp.card_id = ${cols.cardId}
  )`;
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

function finishPriceSql(details: SQL, cols: CardFinishSqlColumns, key: CardPriceKey): SQL {
  return sql`(${details} -> 'finishPrices' -> btrim(${cols.foilType}) ->> ${key}::text)::float8`;
}

function stampPriceSql(details: SQL, cols: CardFinishSqlColumns, key: CardPriceKey): SQL {
  return sql`(${details} -> 'stampPrices' -> ${cols.stamp} ->> ${key}::text)::float8`;
}

function tcgplayerConditionPriceSql(
  details: SQL,
  cols: CardFinishSqlColumns & Pick<ScannedCardSqlColumns, "condition">,
  mainPriceApplies: SQL<boolean>,
): SQL {
  const stampPrices = sql`${details} -> 'stampPrices' -> ${cols.stamp}`;
  const finishPrices = sql`${details} -> 'finishPrices' -> btrim(${cols.foilType})`;
  return sql`(CASE WHEN ${cols.condition} <> ${DEFAULT_CARD_CONDITION}::text THEN (CASE
      WHEN ${cols.stamp} IS NOT NULL
        THEN CASE WHEN ${cols.isFoil} THEN ${stampPrices} -> 'priceFoilByCondition' ELSE ${stampPrices} -> 'priceByCondition' END
      WHEN ${cols.isFoil} AND ${finishPrices} ->> 'priceFoil' IS NOT NULL THEN ${finishPrices} -> 'priceFoilByCondition'
      WHEN ${mainPriceApplies}
        THEN CASE WHEN ${cols.isFoil} THEN ${details} -> 'priceFoilByCondition' ELSE ${details} -> 'priceByCondition' END
    END ->> ${cols.condition})::float8 END)`;
}

function isFoilTypeUnspecifiedSql(cols: CardFinishSqlColumns): SQL {
  return sql`(COALESCE(btrim(${cols.foilType}), '') = '' OR lower(btrim(${cols.foilType})) = ${FOIL_FINISH_LABEL.toLowerCase()}::text)`;
}

export function isInPricedLanguageSql(
  cardPricesAlias: string,
  { language }: Pick<ScannedCardSqlColumns, "language">,
): SQL<boolean> {
  return sql<boolean>`(${language} IS NULL OR lower(${language}) = lower(${sql.raw(cardPricesAlias)}.lang))`;
}

function appliesToCopyLanguageSql(
  source: PriceSource,
  cardPricesAlias: string,
  cols: Pick<ScannedCardSqlColumns, "language">,
): SQL<boolean> {
  return source === PRICE_SOURCE_FOR_ALL_LANGUAGES
    ? sql<boolean>`true`
    : isInPricedLanguageSql(cardPricesAlias, cols);
}

export function priceRulesKeySql(cardPricesAlias: string): SQL<string | null> {
  return sql<string | null>`('rules' || ${sql.raw(cardPricesAlias)}.rules_version)`;
}

export function hasNewPriceRulesSql(collectionCardId: SQL, cardPricesAlias: string): SQL<boolean> {
  return sql<boolean>`COALESCE((
    SELECT w.priced_as NOT LIKE ('%|' || ${priceRulesKeySql(cardPricesAlias)})
    FROM card_price_watches w
    WHERE w.collection_card_id = ${collectionCardId}
  ), false)`;
}

export function mainPriceAppliesSql(
  cardPricesAlias: string,
  cols: CardFinishSqlColumns,
  source: PriceSource,
): SQL<boolean> {
  const details = sql.raw(`${cardPricesAlias}.details`);
  return sql<boolean>`(${appliesToCopyLanguageSql(source, cardPricesAlias, cols)} AND ${cols.stamp} IS NULL AND (
    ${cols.isFoil} IS NOT TRUE
    OR CASE WHEN ${isFoilTypeUnspecifiedSql(cols)}
      THEN COALESCE(${details} ->> 'hasSeveralFoilTypes', 'false') <> 'true'
      ELSE COALESCE(jsonb_exists(${details} -> 'mainFoilTypes', btrim(${cols.foilType})), false)
    END
  ))`;
}

function scannedPriceFrom(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  cardPricesAlias: string,
  value: (key: CardPriceKey) => SQL,
  { includesFinishAndStampPrices }: { includesFinishAndStampPrices: boolean },
): SQL<number | null> {
  const fields = PRICE_SOURCE_FIELDS[pricing.source];
  const details = sql.raw(`${cardPricesAlias}.details`);
  const mainPriceApplies = mainPriceAppliesSql(cardPricesAlias, cols, pricing.source);
  const mainPrice = sql`CASE WHEN ${mainPriceApplies} THEN CASE WHEN ${cols.isFoil} THEN ${value(fields.priceFoil)} ELSE ${value(fields.price)} END END`;
  const stampPrice = sql`CASE WHEN ${cols.isFoil} THEN ${stampPriceSql(details, cols, fields.priceFoil)} ELSE ${stampPriceSql(details, cols, fields.price)} END`;
  const exactPrice = includesFinishAndStampPrices
    ? sql`CASE WHEN NOT ${appliesToCopyLanguageSql(pricing.source, cardPricesAlias, cols)} THEN NULL
        WHEN ${cols.stamp} IS NOT NULL THEN ${stampPrice}
        WHEN ${cols.isFoil} THEN COALESCE(${finishPriceSql(details, cols, fields.priceFoil)}, ${mainPrice})
        ELSE ${mainPrice} END`
    : mainPrice;
  const priceForCondition = sql<
    number | null
  >`((${exactPrice}) * ${conditionFactorSql(cols.condition, pricing.conditionMultipliers)})`;
  if (!includesFinishAndStampPrices || pricing.source !== "tcgplayer") return priceForCondition;
  return sql<number | null>`COALESCE(
    CASE WHEN ${appliesToCopyLanguageSql(pricing.source, cardPricesAlias, cols)}
      THEN ${tcgplayerConditionPriceSql(details, cols, mainPriceApplies)} END,
    ${priceForCondition})`;
}

function currentMainPriceSql(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  cardPricesAlias: string,
): SQL<number | null> {
  return scannedPriceFrom(
    pricing,
    cols,
    cardPricesAlias,
    (key) => sql.raw(`${cardPricesAlias}.${CARD_PRICE_COLUMNS[key]}`),
    { includesFinishAndStampPrices: false },
  );
}

function priceAtScanSql(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  cardPricesAlias: string,
): SQL<number | null> {
  return scannedPriceFrom(
    pricing,
    cols,
    cardPricesAlias,
    (key) => (isCardPriceAtScanKey(key) ? sql`${cols.savedPrices[key]}` : sql`NULL::float8`),
    { includesFinishAndStampPrices: false },
  );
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
    cardPricesAlias,
    (key) => sql.raw(`${cardPricesAlias}.${CARD_PRICE_COLUMNS[key]}`),
    { includesFinishAndStampPrices: true },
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
      'priceCardKingdomFoil', ${cp}.price_card_kingdom_foil,
      'priceManapool', ${cp}.price_manapool,
      'priceManapoolFoil', ${cp}.price_manapool_foil
    ) || COALESCE(${cp}.details, '{}'::jsonb))`;
}

function allLanguagesPricesJsonSql(cardPricesAlias: string): SQL {
  const cp = sql.raw(cardPricesAlias);
  const pairs = [
    ...ALL_LANGUAGES_PRICE_KEYS.map(
      (key) => sql`${key}::text, ${cp}.${sql.raw(CARD_PRICE_COLUMNS[key])}`,
    ),
    ...ALL_LANGUAGES_PRICE_DETAIL_KEYS.map((key) => sql`${key}::text, ${cp}.details -> ${key}::text`),
  ];
  const stampPairs = sql.join(
    CARDMARKET_STAMP_PRICE_KEYS.map((key) => sql`${key}::text, stamp.value -> ${key}::text`),
    sql`, `,
  );
  return sql`jsonb_strip_nulls(jsonb_build_object(${sql.join(pairs, sql`, `)}, 'finishPrices', (
      SELECT jsonb_object_agg(finish.key, jsonb_build_object('priceEurFoil', finish.value -> 'priceEurFoil'))
      FROM jsonb_each(${cp}.details -> 'finishPrices') finish
      WHERE finish.value -> 'priceEurFoil' IS NOT NULL
    ), 'stampPrices', (
      SELECT jsonb_object_agg(stamp.key, jsonb_build_object(${stampPairs}))
      FROM jsonb_each(${cp}.details -> 'stampPrices') stamp
      WHERE stamp.value ? 'cardmarketPrice' OR stamp.value ? 'cardmarketPriceFoil'
    )))`;
}

function cardPricesAtScanJsonSql(
  savedCard: SQL,
  priceKeys: readonly CardPriceKey[] = CARD_PRICE_AT_SCAN_KEYS,
): SQL {
  const pairs = priceKeys.map(
    (key) =>
      sql`${key}::text, CASE WHEN jsonb_typeof(${savedCard} -> ${key}::text) = 'number' THEN ${savedCard} -> ${key}::text END`,
  );
  return sql`jsonb_build_object('pricesAtScan', jsonb_strip_nulls(jsonb_build_object(${sql.join(pairs, sql`, `)})))`;
}

export function cardWithoutSavedPricesSql(card: SQL): SQL {
  return sql`((${card}) - ${pgTextArray([...SAVED_CARD_PRICE_KEYS])}::text[])`;
}

export function cardWithStoredPricesSql(
  card: SQL,
  cols: ScannedCardSqlColumns = COLLECTION_CARD_SQL_COLUMNS,
): SQL {
  const prices = storedCardPriceSelect(
    cols,
    sql`CASE WHEN ${isInPricedLanguageSql("cp", cols)}
      THEN ${cardPricesAtScanJsonSql(card)} || ${joinedCardPricesJsonSql()}
      ELSE ${cardPricesAtScanJsonSql(card, ALL_LANGUAGES_PRICE_KEYS)} || ${allLanguagesPricesJsonSql("cp")}
    END`,
  );
  return sql`(${cardWithoutSavedPricesSql(card)} || COALESCE(${prices}, ${cardPricesAtScanJsonSql(card)}))`;
}

export function joinedScannedCardPriceRiseSql(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  cardPricesAlias: string,
): SQL<number | null> {
  const currentPrice = currentMainPriceSql(pricing, cols, cardPricesAlias);
  const priceAtScan = priceAtScanSql(pricing, cols, cardPricesAlias);
  return sql<number | null>`(${currentPrice} - ${priceAtScan})`;
}

export function joinedScannedCardPriceChangeRatioSql(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  cardPricesAlias: string,
): SQL<number | null> {
  const currentPrice = currentMainPriceSql(pricing, cols, cardPricesAlias);
  const priceAtScan = priceAtScanSql(pricing, cols, cardPricesAlias);
  return sql<number | null>`(CASE WHEN ${priceAtScan} > 0 THEN (${currentPrice} - ${priceAtScan}) / ${priceAtScan} END)`;
}

export function joinedScannedCardPriceChangeAmountSql(
  pricing: OrgPricing,
  cols: ScannedCardSqlColumns,
  cardPricesAlias: string,
): SQL<number | null> {
  const priceAtScan = priceAtScanSql(pricing, cols, cardPricesAlias);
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

function latestPriceBasisDaySql(
  card: Pick<CardPriceMoveColumns, "gameKey" | "lang" | "cardId">,
): SQL {
  return sql`COALESCE((
    SELECT max(basis.day)
    FROM card_price_history basis
    WHERE basis.game_key = ${card.gameKey}
      AND basis.lang = ${card.lang}
      AND basis.card_id = ${card.cardId}
      AND basis.starts_new_price_basis
  ), '-infinity'::date)`;
}

export function cardSourcePriceDaysAgoSql(
  pricing: OrgPricing,
  card: Pick<CardPriceMoveColumns, "gameKey" | "lang" | "cardId" | "isFoil" | "mainPriceApplies">,
  days: number,
): SQL<number | null> {
  const fields = PRICE_SOURCE_FIELDS[pricing.source];
  const dayCondition = sql`h.day <= current_date - ${days}::int AND h.day >= ${latestPriceBasisDaySql(card)}`;
  return sql<number | null>`(CASE WHEN NOT ${card.mainPriceApplies} THEN NULL
    WHEN ${card.isFoil}
    THEN ${cardPriceHistoryValueSql(card, fields.priceFoil, dayCondition)}
    ELSE ${cardPriceHistoryValueSql(card, fields.price, dayCondition)}
  END)`;
}

export function collectionCardPriceMoveColumns({ source }: OrgPricing): CardPriceMoveColumns {
  return {
    gameKey: sql`card_prices.game_key`,
    lang: sql`card_prices.lang`,
    cardId: sql`card_prices.card_id`,
    isFoil: sql`${collectionCards.isFoil}`,
    condition: sql`${collectionCards.condition}`,
    mainPriceApplies: mainPriceAppliesSql("card_prices", COLLECTION_CARD_SQL_COLUMNS, source),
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
    position === 1
      ? sql`((array_agg(${centsColumn(key)} ORDER BY recent_days.day DESC))[1])::float8 / 100`
      : sql`(CASE WHEN (array_agg(recent_days.starts_new_price_basis ORDER BY recent_days.day DESC))[1] THEN NULL
          ELSE (array_agg(${centsColumn(key)} ORDER BY recent_days.day DESC))[2] END)::float8 / 100`;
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
  card: Pick<CardPriceMoveColumns, "isFoil" | "condition" | "mainPriceApplies">,
  recentHistoryAlias: string,
): SQL<number | null> {
  const recent = (column: string) => sql.raw(`${recentHistoryAlias}.${column}`);
  return sql<number | null>`(
    CASE WHEN NOT ${card.mainPriceApplies} THEN NULL
      WHEN ${card.isFoil}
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
    sql`(${cardPriceHistoryValueSql(card, key, sql`h.day = ${day} AND NOT h.starts_new_price_basis`)} - ${cardPriceHistoryValueSql(card, key, sql`h.day < ${day}`)})`;
  return sql<number | null>`(
    CASE WHEN NOT ${card.mainPriceApplies} THEN NULL
      WHEN ${card.isFoil}
      THEN ${moveOf(fields.priceFoil)}
      ELSE ${moveOf(fields.price)}
    END * ${conditionFactorSql(card.condition, pricing.conditionMultipliers)}
  )`;
}
