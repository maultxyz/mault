import {
  addDaysToUtcDay,
  DEFAULT_CARD_CONDITION,
  PRICE_SOURCE_FIELDS,
  STATS_PRICE_BUCKETS,
  STATS_RANGE_DAYS,
  STATS_RANGES,
  STATS_TOP_CARDS_LIMIT,
  STATS_WEEKLY_BUCKET_MIN_DAYS,
  type OrgPricing,
  type StatsActivityBucket,
  type StatsRange,
  type StatsReport,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import { authQuery, storedSnapshotAuthQuery, type Transaction } from "../db";
import { findCardsCollection } from "../routes/collections/cards-query";
import {
  cardWithoutSavedPricesSql,
  joinedScannedCardPriceSql,
  storedPricesOfCardKeysSql,
} from "./card-price-sql";
import {
  CARD_PRICE_RULES_VERSION,
  INVENTORY_GROUP_KEY_COLUMNS,
  STATS_CARD_ROW_ALIAS,
  STATS_CARD_ROW_SQL_COLUMNS,
} from "./constants/card-prices";
import { readStoredCardStats } from "./collection-card-stats";
import { ORG_CARD_SNAPSHOT_TRANSACTION_SETTINGS } from "./constants/database";
import { STATS_REPORT_VARIANT_PREFIX } from "./constants/stored-snapshots";
import type { CardsCollection } from "./interfaces/collections";
import type {
  LoadedStatsReport,
  StatsDailyActivity,
  StatsReportSnapshot,
  StatsReportSnapshotRow,
} from "./interfaces/stats";
import { inventoryCardSql, inventoryRowsOfGroupLateralSql } from "./inventory-sql";
import { readStoredOrgCardStats } from "./org-card-stats";
import { loadOrgPricing } from "./price-source";
import { hydrateSavedCards } from "./saved-cards";

function priceBucketsSql(): SQL {
  const buckets = STATS_PRICE_BUCKETS.map(({ key, min, max }) => {
    const upper = max == null ? sql`true` : sql`price < ${max}`;
    const inBucket = sql`price > 0 AND price >= ${min} AND ${upper}`;
    return sql`json_build_object(
      'key', ${key}::text,
      'count', (count(*) FILTER (WHERE ${inBucket}))::int,
      'value', COALESCE(sum(price) FILTER (WHERE ${inBucket}), 0)::float8
    )`;
  });
  return sql`json_build_array(${sql.join(buckets, sql`, `)})`;
}

function figureByRangeJsonSql(day: string, figureOfCardsAddedIn: (inRange: SQL) => SQL): SQL {
  const pairs = STATS_RANGES.map((range) => {
    const inRange = sql`created_at >= (${day}::date - ${STATS_RANGE_DAYS[range] - 1}::int)::timestamp`;
    return sql`${range}::text, ${figureOfCardsAddedIn(inRange)}`;
  });
  return sql`json_build_object(${sql.join(pairs, sql`, `)})`;
}

function isWeeklyStatsRange(range: StatsRange): boolean {
  return STATS_RANGE_DAYS[range] >= STATS_WEEKLY_BUCKET_MIN_DAYS;
}

function utcWeekStartOf(day: string): string {
  const daysSinceMonday = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
  return addDaysToUtcDay(day, -daysSinceMonday);
}

export function statsActivityForRange(
  dailyActivity: StatsDailyActivity[],
  today: string,
  range: StatsRange,
): StatsActivityBucket[] {
  const isWeekly = isWeeklyStatsRange(range);
  const bucketStartOf = (day: string) => (isWeekly ? utcWeekStartOf(day) : day);
  const daysPerBucket = isWeekly ? 7 : 1;
  const firstDay = addDaysToUtcDay(today, -(STATS_RANGE_DAYS[range] - 1));
  const lastBucketStart = bucketStartOf(today);
  const buckets = new Map<string, StatsActivityBucket>();
  for (
    let start = bucketStartOf(firstDay);
    start <= lastBucketStart;
    start = addDaysToUtcDay(start, daysPerBucket)
  ) {
    buckets.set(start, { start, count: 0, value: 0 });
  }
  for (const entry of dailyActivity) {
    if (entry.day < firstDay) continue;
    const bucket = buckets.get(bucketStartOf(entry.day));
    if (!bucket) continue;
    bucket.count += entry.count;
    bucket.value += entry.value;
  }
  return [...buckets.values()];
}

export function statsReportForRange(
  snapshot: StatsReportSnapshot,
  range: StatsRange,
): StatsReport {
  return {
    scope: snapshot.scope,
    range,
    bucket: isWeeklyStatsRange(range) ? "week" : "day",
    totals: {
      ...snapshot.totals,
      collectionCount: snapshot.collections.length,
      scansInRange: snapshot.totals.scansInRange[range],
      valueAddedInRange: snapshot.totals.valueAddedInRange[range],
    },
    activity: statsActivityForRange(snapshot.dailyActivity, snapshot.day, range),
    priceBuckets: snapshot.priceBuckets,
    topCards: snapshot.topCards,
    collections: snapshot.collections.map((row) => ({
      ...row,
      scansInRange: row.scansInRange[range],
      valueAddedInRange: row.valueAddedInRange[range],
    })),
    games: snapshot.games,
    breakdown: snapshot.breakdown,
    costsVisible: true,
    valueHistory: null,
  };
}

export async function loadStatsReportSnapshot(
  tx: Transaction,
  orgId: string,
  collection: CardsCollection | null,
  pricing: OrgPricing,
  day: string,
): Promise<StatsReportSnapshot> {
  const currency = PRICE_SOURCE_FIELDS[pricing.source].currency;
  const cardRow = sql.raw(STATS_CARD_ROW_ALIAS);
  const cardPrice = joinedScannedCardPriceSql(pricing, STATS_CARD_ROW_SQL_COLUMNS, "cp");
  const groupColumnNames = INVENTORY_GROUP_KEY_COLUMNS.filter((column) => column !== "collection_id");
  const groupColumnsOf = (alias: string) =>
    sql.raw(groupColumnNames.map((column) => `${alias}.${column}`).join(", "));
  const longestRangeDays = Math.max(...STATS_RANGES.map((range) => STATS_RANGE_DAYS[range]));
  const isoTimestamp = sql.raw(`'YYYY-MM-DD"T"HH24:MI:SS"Z"'`);
  const scope = collection ? sql`c.id = ${collection.id}` : sql`c.is_deleted = false`;
  const valueAddedByRange = figureByRangeJsonSql(
    day,
    (inRange) => sql`COALESCE(sum(price) FILTER (WHERE price > 0 AND ${inRange}), 0)::float8`,
  );
  const zeroByRange = figureByRangeJsonSql(day, () => sql`0`);

  const result = await tx.execute(sql`
    WITH live AS MATERIALIZED (
      SELECT c.id, c.guid::text AS guid, c.name, c.lang, g.key AS game_key, g.name AS game_name
      FROM collections c
      LEFT JOIN games g ON g.id = c.game_id
      WHERE c.org_id = ${orgId} AND ${scope}
    ),
    card_rows AS MATERIALIZED (
      SELECT live.id AS collection_id, live.game_key,
        COALESCE(owned.card_lang, live.lang) AS price_lang, owned.*
      FROM live
      CROSS JOIN LATERAL (
        SELECT ${groupColumnsOf("cc")},
          ((cc.low_confidence_match OR cc.has_alternative_matches) AND NOT cc.is_reviewed) AS needs_review,
          cc.is_corrected, cc.created_at,
          (CASE WHEN cc.acquisition_currency = ${currency} THEN cc.acquisition_cost END)::float8 AS cost
        FROM collection_cards cc
        WHERE cc.collection_id = live.id
          AND cc.org_id = ${orgId}
          AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
        OFFSET 0
      ) owned
    ),
    card_keys AS MATERIALIZED (
      SELECT game_key, price_lang AS lang, card_id,
        bool_or(is_foil OR stamp IS NOT NULL OR condition <> ${DEFAULT_CARD_CONDITION}::text) AS needs_price_details
      FROM card_rows
      GROUP BY 1, 2, 3
    ),
    card_key_prices AS MATERIALIZED (
      ${storedPricesOfCardKeysSql("card_keys")}
    ),
    base AS MATERIALIZED (
      SELECT ${cardRow}.*, (${cardPrice})::float8 AS price
      FROM card_rows ${cardRow}
      LEFT JOIN card_key_prices cp
        ON cp.game_key = ${cardRow}.game_key
        AND cp.lang = ${cardRow}.price_lang
        AND cp.card_id = ${cardRow}.card_id
    ),
    top_groups AS (
      SELECT DISTINCT collection_id, game_key, price_lang, ${groupColumnsOf("base")}, price
      FROM base
      WHERE price >= (
        SELECT min(top_prices.price)
        FROM (
          SELECT price FROM base WHERE price > 0
          ORDER BY price DESC
          LIMIT ${STATS_TOP_CARDS_LIMIT}
        ) top_prices
      )
    ),
    collection_totals AS (
      SELECT collection_id,
        count(*)::int AS row_count,
        COALESCE(sum(price) FILTER (WHERE price > 0), 0)::float8 AS total_value,
        COALESCE(avg(price) FILTER (WHERE price > 0), 0)::float8 AS avg_value,
        ${figureByRangeJsonSql(day, (inRange) => sql`(count(*) FILTER (WHERE ${inRange}))::int`)} AS scans_in_range,
        ${valueAddedByRange} AS value_added_in_range,
        to_char(max(created_at), ${isoTimestamp}) AS last_scan_at,
        (count(*) FILTER (WHERE NOT is_corrected AND needs_review))::int AS needs_review_count,
        COALESCE(sum(cost), 0)::float8 AS cost_basis,
        count(cost)::int AS costed_count,
        COALESCE(sum(price) FILTER (WHERE price > 0 AND cost IS NOT NULL), 0)::float8 AS costed_value
      FROM base
      GROUP BY collection_id
    ),
    collection_unique_cards AS (
      SELECT collection_id, count(*)::int AS unique_count
      FROM (SELECT DISTINCT collection_id, card_id FROM base) distinct_cards
      GROUP BY collection_id
    ),
    per_collection AS (
      SELECT live.guid, live.name, live.game_key, live.game_name AS "gameName",
        COALESCE(totals.row_count, 0) AS row_count,
        COALESCE(totals.row_count, 0) AS "cardCount",
        COALESCE(unique_cards.unique_count, 0) AS "uniqueCount",
        COALESCE(totals.total_value, 0)::float8 AS "totalValue",
        COALESCE(totals.avg_value, 0)::float8 AS "avgValue",
        COALESCE(totals.scans_in_range, ${zeroByRange}) AS "scansInRange",
        COALESCE(totals.value_added_in_range, ${zeroByRange}) AS "valueAddedInRange",
        totals.last_scan_at AS "lastScanAt",
        COALESCE(totals.needs_review_count, 0) AS "needsReviewCount",
        COALESCE(totals.cost_basis, 0)::float8 AS "costBasis",
        COALESCE(totals.costed_count, 0) AS "costedCount",
        COALESCE(totals.costed_value, 0)::float8 AS "costedValue"
      FROM live
      LEFT JOIN collection_totals totals ON totals.collection_id = live.id
      LEFT JOIN collection_unique_cards unique_cards ON unique_cards.collection_id = live.id
    )
    SELECT
      overall.totals,
      (
        SELECT COALESCE(json_agg(json_build_object(
          'day', to_char(daily.day, 'YYYY-MM-DD'),
          'count', daily.count,
          'value', daily.value
        ) ORDER BY daily.day), '[]'::json)
        FROM (
          SELECT date_trunc('day', created_at) AS day,
            count(*)::int AS count,
            COALESCE(sum(price) FILTER (WHERE price > 0), 0)::float8 AS value
          FROM base
          WHERE created_at >= (${day}::date - ${longestRangeDays - 1}::int)::timestamp
          GROUP BY 1
        ) daily
      ) AS daily_activity,
      overall.price_buckets,
      (
        SELECT COALESCE(json_agg(json_build_object(
          'scanId', top.scan_id,
          'collectionGuid', live.guid,
          'collectionName', live.name,
          'card', ${cardWithoutSavedPricesSql(sql`top.card - 'raw'`)},
          'gameKey', top.game_key,
          'cardLang', top.price_lang,
          'isFoil', top.is_foil,
          'price', top.price,
          'scannedAt', to_char(top.scanned_at, ${isoTimestamp})
        ) ORDER BY top.price DESC, top.scanned_at DESC), '[]'::json)
        FROM (
          SELECT top_group.collection_id, top_group.game_key, top_group.price_lang,
            top_group.is_foil, top_group.price, cc.scan_id, cc.card, cc.scanned_at
          FROM top_groups top_group
          ${inventoryRowsOfGroupLateralSql(orgId, "top_group", sql`cc.guid::text AS scan_id, cc.card, cc.scanned_at`)}
          ORDER BY top_group.price DESC, cc.scanned_at DESC
          LIMIT ${STATS_TOP_CARDS_LIMIT}
        ) top
        JOIN live ON live.id = top.collection_id
      ) AS top_cards,
      (
        SELECT COALESCE(json_agg(r ORDER BY r."totalValue" DESC, r.name), '[]'::json) FROM (
          SELECT guid, name, "gameName", "cardCount", "uniqueCount", "totalValue", "avgValue",
            "scansInRange", "valueAddedInRange", "lastScanAt", "needsReviewCount", "costBasis", "costedCount", "costedValue"
          FROM per_collection
        ) r
      ) AS collections,
      (
        SELECT COALESCE(json_agg(g ORDER BY g."totalValue" DESC), '[]'::json) FROM (
          SELECT game_key AS key, "gameName" AS name,
            sum(row_count)::int AS "cardCount",
            sum("totalValue")::float8 AS "totalValue"
          FROM per_collection
          WHERE row_count > 0
          GROUP BY game_key, "gameName"
        ) g
      ) AS games
    FROM (
      SELECT
        json_build_object(
          'cardCount', count(*)::int,
          'uniqueCount', (SELECT count(*)::int FROM (SELECT DISTINCT card_id FROM base) distinct_cards),
          'totalValue', COALESCE(sum(price) FILTER (WHERE price > 0), 0)::float8,
          'avgValue', COALESCE(avg(price) FILTER (WHERE price > 0), 0)::float8,
          'priceableCount', (count(*) FILTER (WHERE price > 0))::int,
          'foilCount', (count(*) FILTER (WHERE is_foil))::int,
          'needsReviewCount', (count(*) FILTER (WHERE NOT is_corrected AND needs_review))::int,
          'correctedCount', (count(*) FILTER (WHERE is_corrected))::int,
          'scansInRange', ${figureByRangeJsonSql(day, (inRange) => sql`(count(*) FILTER (WHERE ${inRange}))::int`)},
          'valueAddedInRange', ${valueAddedByRange},
          'costBasis', COALESCE(sum(cost), 0)::float8,
          'costedCount', count(cost)::int,
          'costedValue', COALESCE(sum(price) FILTER (WHERE price > 0 AND cost IS NOT NULL), 0)::float8
        ) AS totals,
        ${priceBucketsSql()} AS price_buckets
      FROM base
    ) AS overall
  `);
  const row = result.rows[0] as unknown as StatsReportSnapshotRow;

  const topCards = await hydrateSavedCards(
    row.top_cards.map((top) => ({ gameKey: top.gameKey, lang: top.cardLang, card: top.card })),
    { includeRaw: false },
  );

  return {
    scope: collection ? "collection" : "org",
    day,
    currency,
    totals: row.totals,
    dailyActivity: row.daily_activity,
    priceBuckets: STATS_PRICE_BUCKETS.map((definition, index) => ({
      key: definition.key,
      min: definition.min,
      max: definition.max,
      count: row.price_buckets[index]?.count ?? 0,
      value: row.price_buckets[index]?.value ?? 0,
    })),
    topCards: row.top_cards.map(
      ({ gameKey: _gameKey, cardLang: _cardLang, ...top }, i) => ({
        ...top,
        card: topCards[i],
      }),
    ),
    collections: row.collections,
    games: row.games,
    breakdown: null,
  };
}

export async function loadCachedStatsReport(
  jwtClaims: string,
  orgId: string,
  range: StatsRange,
  collectionGuid: string | null,
): Promise<LoadedStatsReport | null> {
  const scope = await authQuery(jwtClaims, async (tx) => {
    const collection = collectionGuid
      ? await findCardsCollection(tx, collectionGuid, orgId)
      : null;
    if (collectionGuid && !collection) return null;
    return { collection, pricing: await loadOrgPricing(tx, orgId) };
  });
  if (!scope) return null;
  const { collection, pricing } = scope;
  const day = new Date().toISOString().slice(0, 10);

  const { payload, isRefreshing } = await readStoredOrgCardStats<StatsReportSnapshot>({
    orgId,
    variant: `${STATS_REPORT_VARIANT_PREFIX}:${collection?.id ?? ""}`,
    pricingKey: `${CARD_PRICE_RULES_VERSION}:${JSON.stringify(pricing)}`,
    day,
    compute: async () => {
      const snapshot = await storedSnapshotAuthQuery(
        jwtClaims,
        (tx) => loadStatsReportSnapshot(tx, orgId, collection, pricing, day),
        ORG_CARD_SNAPSHOT_TRANSACTION_SETTINGS,
      );
      if (!collection) return snapshot;
      const { payload: breakdown } = await readStoredCardStats(collection, pricing);
      return { ...snapshot, breakdown };
    },
  });
  const report = statsReportForRange(payload, range);
  return {
    report: isRefreshing ? { ...report, isRefreshing: true } : report,
    currency: payload.currency,
  };
}
