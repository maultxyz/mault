import {
  ORG_OVERVIEW_ACTIVITY_DAYS,
  ORG_OVERVIEW_RECENT_CARDS_LIMIT,
  ORG_OVERVIEW_WEEK_DAYS,
  SCAN_CALENDAR_DAYS,
  type OrgOverview,
  type OrgOverviewCard,
  type OrgOverviewDay,
  type OrgPricing,
  type PlayingCard,
} from "@magic-vault/shared";
import {
  and,
  count,
  desc,
  eq,
  gte,
  inArray,
  sql,
} from "drizzle-orm";
import { authQuery, type Transaction } from "../db";
import { cardPrices, collectionCards, collections, games, orgDailyScanUsage } from "../db/schema";
import {
  cardPriceMoveOnDaySql,
  collectionCardPriceMoveColumns,
  collectionCardPriceRiseSql,
  collectionCardPriceSql,
  collectionCardPricesJoinOn,
} from "./card-price-sql";
import {
  HOME_READ_CACHE_MAX_ENTRIES,
  ORG_OVERVIEW_CACHE_TTL_MS,
} from "./constants/home-read-caches";
import { ONE_DAY_MS } from "./constants/timing";
import type { OrgCardValueSummary } from "./interfaces/org-card-value-summary";
import type { OrgOverviewCardsQuery } from "./interfaces/org-overview";
import { loadStoredOrgCardValueSummary, utcDayKey } from "./org-card-value-summary";
import { createOrgReadCache } from "./org-read-cache";
import { hydrateSavedCards } from "./saved-cards";

const orgOverviewCache = createOrgReadCache<OrgOverview>(
  "org.overview",
  ORG_OVERVIEW_CACHE_TTL_MS,
  HOME_READ_CACHE_MAX_ENTRIES,
);

function fillDays(
  rows: { day: string; count: number }[],
  dayCount: number,
): OrgOverviewDay[] {
  const counts = new Map(rows.map((row) => [row.day, Number(row.count)]));
  const today = Date.now();
  return Array.from({ length: dayCount }, (_, i) => {
    const date = utcDayKey(new Date(today - (dayCount - 1 - i) * ONE_DAY_MS));
    return { date, count: counts.get(date) ?? 0 };
  });
}

async function loadScanCalendarDays(
  tx: Transaction,
  orgId: string,
): Promise<OrgOverviewDay[]> {
  const firstDay = utcDayKey(
    new Date(Date.now() - (SCAN_CALENDAR_DAYS - 1) * ONE_DAY_MS),
  );
  const rows = await tx
    .select({ day: orgDailyScanUsage.day, count: orgDailyScanUsage.scanCount })
    .from(orgDailyScanUsage)
    .where(
      and(
        eq(orgDailyScanUsage.orgId, orgId),
        gte(orgDailyScanUsage.day, firstDay),
      ),
    );
  return fillDays(rows, SCAN_CALENDAR_DAYS);
}

export async function loadOrgOverviewCards(
  tx: Transaction,
  orgId: string,
  pricing: OrgPricing,
  { where, orderBy, limit, latestPriceUpdateDay }: OrgOverviewCardsQuery,
): Promise<OrgOverviewCard[]> {
  const cardPrice = collectionCardPriceSql(pricing);
  const rows = await tx
    .select({
      scanId: collectionCards.guid,
      collectionGuid: collections.guid,
      collectionName: collections.name,
      card: sql<PlayingCard>`${collectionCards.card} - 'raw'`,
      isFoil: collectionCards.isFoil,
      scannedAt: collectionCards.scannedAt,
      price: cardPrice,
      priceChangeSinceScan: collectionCardPriceRiseSql(pricing),
      priceChangeInLatestUpdate: latestPriceUpdateDay
        ? cardPriceMoveOnDaySql(pricing, collectionCardPriceMoveColumns(pricing), sql`${latestPriceUpdateDay}::date`)
        : sql<number | null>`NULL::float8`,
      collectionLang: collections.lang,
      gameKey: games.key,
    })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .leftJoin(games, eq(games.id, collections.gameId))
    .leftJoin(cardPrices, collectionCardPricesJoinOn())
    .where(
      and(
        eq(collectionCards.orgId, orgId),
        eq(collections.orgId, orgId),
        eq(collections.isDeleted, false),
        where,
      ),
    )
    .orderBy(orderBy)
    .limit(limit);
  const cards = await hydrateSavedCards(
    rows.map((row) => ({ gameKey: row.gameKey, lang: row.collectionLang, card: row.card })),
    { includeRaw: false },
  );
  return rows.map((row, i) => ({
    scanId: row.scanId!,
    collectionGuid: row.collectionGuid!,
    collectionName: row.collectionName,
    card: cards[i],
    isFoil: row.isFoil,
    price: row.price == null ? null : Number(row.price),
    priceChangeSinceScan: row.priceChangeSinceScan == null ? null : Number(row.priceChangeSinceScan),
    priceChangeInLatestUpdate:
      row.priceChangeInLatestUpdate == null ? null : Number(row.priceChangeInLatestUpdate),
    scannedAt: row.scannedAt.toISOString(),
  }));
}

export async function loadOrgOverview(
  tx: Transaction,
  orgId: string,
  valueSummary: OrgCardValueSummary,
): Promise<OrgOverview> {
  const { pricing } = valueSummary;
  const cardPrice = collectionCardPriceSql(pricing);
  const liveCollections = and(
    eq(collections.orgId, orgId),
    eq(collections.isDeleted, false),
  );
  const valueRows = valueSummary.collection_values;
  const topCardScanIds = valueSummary.top_card_scan_ids;
  const cardCount = valueRows.reduce(
    (sum, row) => sum + Number(row.cardCount),
    0,
  );
  const totalValue = valueRows.reduce(
    (sum, row) => sum + (row.value == null ? 0 : Number(row.value)),
    0,
  );

  const since = new Date(
    Date.now() - (ORG_OVERVIEW_ACTIVITY_DAYS - 1) * ONE_DAY_MS,
  );
  since.setUTCHours(0, 0, 0, 0);
  const dayKey = sql<string>`to_char(date_trunc('day', ${collectionCards.createdAt}), 'YYYY-MM-DD')`;
  const dayRows = await tx
    .select({ day: dayKey, count: count(collectionCards.id) })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .where(
      and(
        eq(collectionCards.orgId, orgId),
        liveCollections,
        gte(collectionCards.createdAt, since),
      ),
    )
    .groupBy(dayKey);

  const topCards =
    topCardScanIds.length > 0
      ? await loadOrgOverviewCards(tx, orgId, pricing, {
          where: inArray(collectionCards.guid, topCardScanIds),
          orderBy: desc(cardPrice),
          limit: topCardScanIds.length,
        })
      : [];
  const recentCards = await loadOrgOverviewCards(tx, orgId, pricing, {
    orderBy: desc(collectionCards.createdAt),
    limit: ORG_OVERVIEW_RECENT_CARDS_LIMIT,
  });

  const scanCalendar = await loadScanCalendarDays(tx, orgId);

  const scansByDay = fillDays(dayRows, ORG_OVERVIEW_ACTIVITY_DAYS);
  return {
    collectionCount: valueRows.length,
    cardCount,
    totalValue,
    scansToday: scansByDay[scansByDay.length - 1]?.count ?? 0,
    scansThisWeek: scansByDay
      .slice(-ORG_OVERVIEW_WEEK_DAYS)
      .reduce((sum, day) => sum + day.count, 0),
    scansByDay,
    scanCalendar,
    collectionValues: Object.fromEntries(
      valueRows
        .filter((row) => row.guid && row.value != null)
        .map((row) => [row.guid!, Number(row.value)]),
    ),
    topCards,
    recentCards,
    ...(valueSummary.is_value_pending ? { isValuePending: true } : {}),
  };
}

export async function loadCachedOrgOverview(
  jwtClaims: string,
  orgId: string,
): Promise<OrgOverview> {
  const {
    payload: valueSummary,
    version,
    isRefreshing,
  } = await loadStoredOrgCardValueSummary(jwtClaims, orgId);
  const overview = await orgOverviewCache.get(
    orgId,
    `${utcDayKey()}:${version}`,
    () => authQuery(jwtClaims, (tx) => loadOrgOverview(tx, orgId, valueSummary)),
  );
  return isRefreshing ? { ...overview, isRefreshing: true } : overview;
}
