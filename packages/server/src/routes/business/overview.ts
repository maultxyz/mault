import {
  BUSINESS_OVERVIEW_LATEST_ITEMS,
  BUSINESS_OVERVIEW_SALES_DAYS,
  cardReservationGroupStage,
  groupCardReservationsByRequest,
  MARKETPLACE_KEYS,
  MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
  releasedMarketplaces,
  type BusinessOverview,
  type BusinessOverviewReservations,
  type BusinessOverviewSales,
  type BusinessOverviewSalesChannel,
} from "@magic-vault/shared";
import { and, desc, eq, sql } from "drizzle-orm";
import { bulkJobForSubjectSql } from "../../lib/bulk-jobs/jobs";
import { Hono } from "hono";
import type { Transaction } from "../../db";
import { cardSales, collectionCards, fulfilmentOrders, intakeLots } from "../../db/schema";
import {
  BUSINESS_OVERVIEW_CACHE_MAX_ENTRIES,
  BUSINESS_OVERVIEW_CACHE_TTL_MS,
} from "../../lib/constants/business-overview";
import type { BusinessMarketplaceOverviews } from "../../lib/interfaces/business-overview";
import { createOrgReadCache } from "../../lib/org-read-cache";
import { listOwnerCardReservations } from "../../lib/card-reservations";
import { inventoryCardSql } from "../../lib/inventory-sql";
import { isListedOnMarketplaceSql, marketplaceListedAtSql } from "../../lib/marketplace-listings";
import { isOrderReadyToComplete, summarizeOrder, toOrderLines } from "../../lib/orders";
import { loadOrgPricing } from "../../lib/price-source";
import { isFeatureEnabled, resolvedFeatureFlags } from "../../lib/feature-flags";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { businessQuery, pricingCurrency } from "./shared";
import { toSalesChannel } from "../../lib/sales-channels";

async function loadIntakeOverview(tx: Transaction, orgId: string): Promise<BusinessOverview["intake"]> {
  const lots = await tx
    .select({
      guid: intakeLots.guid,
      customerName: intakeLots.customerName,
      createdAt: intakeLots.createdAt,
      cardCount: sql<number>`count(${collectionCards.id})::int`,
      bulkJob: bulkJobForSubjectSql(intakeLots.guid, intakeLots.orgId),
    })
    .from(intakeLots)
    .leftJoin(collectionCards, eq(collectionCards.intakeLotId, intakeLots.id))
    .where(
      and(
        eq(intakeLots.orgId, orgId),
        eq(intakeLots.status, "open"),
        eq(intakeLots.isDeleted, false),
      ),
    )
    .groupBy(intakeLots.id)
    .orderBy(desc(intakeLots.createdAt), desc(intakeLots.id));
  return {
    openLotCount: lots.length,
    openCardCount: lots.reduce((sum, lot) => sum + Number(lot.cardCount), 0),
    latestOpenLots: lots.slice(0, BUSINESS_OVERVIEW_LATEST_ITEMS).map((lot) => ({
      guid: lot.guid!,
      customerName: lot.customerName,
      cardCount: Number(lot.cardCount),
      createdAt: lot.createdAt.toISOString(),
      ...(lot.bulkJob ? { bulkJob: lot.bulkJob } : {}),
    })),
  };
}

async function loadPicksOverview(
  tx: Transaction,
  orgId: string,
  canViewCosts: boolean,
): Promise<BusinessOverview["picks"]> {
  const rows = await tx
    .select()
    .from(fulfilmentOrders)
    .where(
      and(
        eq(fulfilmentOrders.orgId, orgId),
        eq(fulfilmentOrders.status, "open"),
        eq(fulfilmentOrders.isDeleted, false),
      ),
    )
    .orderBy(desc(fulfilmentOrders.createdAt), desc(fulfilmentOrders.id));
  const picks = rows.map((row) => summarizeOrder(row, toOrderLines(row.lines), null, canViewCosts));
  return {
    openPickCount: picks.length,
    cardsToPick: picks.reduce((sum, pick) => sum + Math.max(pick.allocated - pick.picked, 0), 0),
    readyToCompleteCount: rows.filter((row) => isOrderReadyToComplete(toOrderLines(row.lines)))
      .length,
    latestOpenPicks: picks.slice(0, BUSINESS_OVERVIEW_LATEST_ITEMS).map((pick) => ({
      guid: pick.guid,
      name: pick.name,
      quantity: pick.allocated,
      picked: pick.picked,
      createdAt: pick.createdAt,
    })),
  };
}

async function loadReservationsOverview(
  tx: Transaction,
  orgId: string,
): Promise<BusinessOverviewReservations> {
  const groups = groupCardReservationsByRequest(await listOwnerCardReservations(tx, orgId, "active"));
  const counts: BusinessOverviewReservations = {
    readyForPickup: 0,
    toPull: 0,
    beingPicked: 0,
    waiting: 0,
  };
  for (const group of groups) {
    const stage = cardReservationGroupStage(group);
    if (stage && stage in counts) counts[stage as keyof BusinessOverviewReservations] += 1;
  }
  return counts;
}

async function loadSalesOverview(
  tx: Transaction,
  orgId: string,
  canViewCosts: boolean,
): Promise<BusinessOverview["sales"]> {
  const currency = pricingCurrency(await loadOrgPricing(tx, orgId));
  const result = await tx.execute(sql`
    SELECT
      to_char(sales_day.day, 'YYYY-MM-DD') AS day,
      count(${cardSales.id})::int AS card_count,
      sum(${cardSales.salePrice}) FILTER (WHERE ${cardSales.currency} = ${currency}) AS revenue,
      sum(${cardSales.acquisitionCost}) FILTER (WHERE ${cardSales.currency} = ${currency} AND ${cardSales.acquisitionCost} IS NOT NULL AND ${cardSales.salePrice} IS NOT NULL) AS cost_of_sold,
      sum(${cardSales.salePrice}) FILTER (WHERE ${cardSales.currency} = ${currency} AND ${cardSales.acquisitionCost} IS NOT NULL AND ${cardSales.salePrice} IS NOT NULL) AS costed_revenue,
      count(${cardSales.id}) FILTER (WHERE ${cardSales.currency} = ${currency} AND ${cardSales.acquisitionCost} IS NOT NULL AND ${cardSales.salePrice} IS NOT NULL)::int AS costed_count
    FROM generate_series(
      date_trunc('day', now() AT TIME ZONE 'UTC') - make_interval(days => ${BUSINESS_OVERVIEW_SALES_DAYS - 1}::int),
      date_trunc('day', now() AT TIME ZONE 'UTC'),
      interval '1 day'
    ) AS sales_day(day)
    LEFT JOIN ${cardSales}
      ON ${cardSales.orgId} = ${orgId}
      AND ${cardSales.soldAt} >= sales_day.day
      AND ${cardSales.soldAt} < sales_day.day + interval '1 day'
    GROUP BY sales_day.day
    ORDER BY sales_day.day
  `);
  const rows = result.rows as {
    day: string;
    card_count: number;
    revenue: string | number | null;
    cost_of_sold: string | number | null;
    costed_revenue: string | number | null;
    costed_count: number;
  }[];
  const roundMoney = (value: number) => Math.round(value * 100) / 100;
  const history = rows.map((row) => ({
    day: row.day,
    cardCount: Number(row.card_count),
    revenue: canViewCosts ? roundMoney(Number(row.revenue ?? 0)) : null,
  }));
  const costOfSold = roundMoney(rows.reduce((sum, row) => sum + Number(row.cost_of_sold ?? 0), 0));
  const costedRevenue = rows.reduce((sum, row) => sum + Number(row.costed_revenue ?? 0), 0);
  return {
    cardCount: history.reduce((sum, day) => sum + day.cardCount, 0),
    total: canViewCosts
      ? roundMoney(history.reduce((sum, day) => sum + (day.revenue ?? 0), 0))
      : null,
    costOfSold: canViewCosts ? costOfSold : null,
    profit: canViewCosts ? roundMoney(costedRevenue - costOfSold) : null,
    costedCount: canViewCosts ? rows.reduce((sum, row) => sum + Number(row.costed_count ?? 0), 0) : 0,
    currency,
    history,
  };
}

async function loadSalesChannelsOverview(
  tx: Transaction,
  orgId: string,
): Promise<BusinessOverviewSalesChannel[]> {
  const currency = pricingCurrency(await loadOrgPricing(tx, orgId));
  const result = await tx.execute(sql`
    SELECT
      ${fulfilmentOrders.salesChannel} AS channel,
      count(${cardSales.id})::int AS card_count,
      count(DISTINCT ${cardSales.orderId})::int AS order_count,
      sum(${cardSales.salePrice}) FILTER (WHERE ${cardSales.currency} = ${currency}) AS revenue
    FROM ${cardSales}
    LEFT JOIN ${fulfilmentOrders}
      ON ${fulfilmentOrders.id} = ${cardSales.orderId}
      AND ${fulfilmentOrders.orgId} = ${orgId}
    WHERE ${cardSales.orgId} = ${orgId}
      AND ${cardSales.soldAt} >= date_trunc('day', now() AT TIME ZONE 'UTC')
        - make_interval(days => ${BUSINESS_OVERVIEW_SALES_DAYS - 1}::int)
    GROUP BY ${fulfilmentOrders.salesChannel}
  `);
  const byChannel = new Map<string, BusinessOverviewSalesChannel>();
  for (const row of result.rows as {
    channel: string | null;
    card_count: number;
    order_count: number;
    revenue: string | number | null;
  }[]) {
    const channel = toSalesChannel(row.channel);
    const key = channel ?? "";
    const existing = byChannel.get(key) ?? { channel, revenue: 0, cardCount: 0, orderCount: 0 };
    byChannel.set(key, {
      channel,
      revenue: Math.round(((existing.revenue ?? 0) + Number(row.revenue ?? 0)) * 100) / 100,
      cardCount: existing.cardCount + Number(row.card_count),
      orderCount: existing.orderCount + Number(row.order_count),
    });
  }
  return [...byChannel.values()].sort(
    (a, b) =>
      Number(a.channel === null) - Number(b.channel === null) ||
      (b.revenue ?? 0) - (a.revenue ?? 0) ||
      b.cardCount - a.cardCount,
  );
}

async function loadMarketplaceOverviews(
  tx: Transaction,
  orgId: string,
): Promise<BusinessMarketplaceOverviews> {
  const listings = sql`cc.marketplace_listings`;
  const marketplaceCounts = MARKETPLACE_KEYS.map(
    (marketplace, index) => sql`
      count(*) FILTER (WHERE ${isListedOnMarketplaceSql(listings, marketplace)})::int AS ${sql.raw(`listed_${index}`)},
      count(*) FILTER (
        WHERE ${isListedOnMarketplaceSql(listings, marketplace)}
          AND ${marketplaceListedAtSql(listings, marketplace)}
            > now() - make_interval(hours => ${MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS}::int)
      )::int AS ${sql.raw(`recently_listed_${index}`)}`,
  );
  const result = await tx.execute(sql`
    SELECT
      c.guid::text AS guid,
      c.name AS name,
      count(*) FILTER (WHERE cc.marketplace_listings = '{}'::jsonb AND cc.ready_to_list_at IS NOT NULL)::int AS ready,
      count(*) FILTER (WHERE cc.marketplace_listings = '{}'::jsonb AND cc.ready_to_list_at IS NULL)::int AS not_ready,
      count(*) FILTER (WHERE cc.marketplace_listings <> '{}'::jsonb)::int AS listed,
      ${sql.join(marketplaceCounts, sql`, `)}
    FROM collection_cards cc
    LEFT JOIN collections c ON c.id = cc.collection_id AND c.is_deleted = false
    WHERE cc.org_id = ${orgId}
      AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
    GROUP BY c.id, c.guid, c.name
    ORDER BY c.name
  `);
  const rows = result.rows as Record<string, string | number | null>[];
  const collectionRows = rows
    .filter((row) => row.guid !== null)
    .map((row) => ({
      guid: String(row.guid),
      name: String(row.name),
      readyCardCount: Number(row.ready),
      notReadyCardCount: Number(row.not_ready),
      listedCardCount: Number(row.listed),
    }));
  const sumOf = (column: string) => rows.reduce((total, row) => total + Number(row[column] ?? 0), 0);
  return {
    marketplaceListings: MARKETPLACE_KEYS.map((marketplace, index) => ({
      marketplace,
      listedCardCount: sumOf(`listed_${index}`),
      recentlyListedCardCount: sumOf(`recently_listed_${index}`),
    })),
    listingReadiness: {
      readyCardCount: collectionRows.reduce((total, row) => total + row.readyCardCount, 0),
      notReadyCardCount: collectionRows.reduce((total, row) => total + row.notReadyCardCount, 0),
      collections: collectionRows,
    },
  };
}

function withoutSalesCosts(sales: BusinessOverviewSales): BusinessOverviewSales {
  return {
    ...sales,
    total: null,
    costOfSold: null,
    profit: null,
    costedCount: 0,
    history: sales.history.map((day) => ({ ...day, revenue: null })),
  };
}

const businessOverviewCache = createOrgReadCache<BusinessOverview>(
  "org.businessOverview",
  BUSINESS_OVERVIEW_CACHE_TTL_MS,
  BUSINESS_OVERVIEW_CACHE_MAX_ENTRIES,
);

async function loadBusinessOverview(
  tx: Transaction,
  orgId: string,
  includesReservations: boolean,
  includesMarketplaceListings: boolean,
  includesSalesChannels: boolean,
): Promise<BusinessOverview> {
  return {
    intake: await loadIntakeOverview(tx, orgId),
    picks: await loadPicksOverview(tx, orgId, true),
    reservations: includesReservations ? await loadReservationsOverview(tx, orgId) : null,
    sales: await loadSalesOverview(tx, orgId, true),
    ...(includesMarketplaceListings ? await loadMarketplaceOverviews(tx, orgId) : {}),
    ...(includesSalesChannels ? { salesChannels: await loadSalesChannelsOverview(tx, orgId) } : {}),
  };
}

export const overviewRoute = new Hono<AppEnv>().get("/overview", requireAuth, requireOrg, async (c) => {
  const isStaff = await isPlatformStaff(c.get("userId"));
  return businessQuery(c, async (tx, access) => {
    const orgId = c.get("orgId");
    const includesReservations = access.canFulfilOrders;
    const includesMarketplaceListings = isFeatureEnabled("marketplaceListings", { orgId, isStaff });
    const includesSalesChannels = isFeatureEnabled("salesChannels", { orgId, isStaff });
    const overview = await businessOverviewCache.get(
      orgId,
      JSON.stringify([includesReservations, includesMarketplaceListings, includesSalesChannels]),
      () =>
        loadBusinessOverview(
          tx,
          orgId,
          includesReservations,
          includesMarketplaceListings,
          includesSalesChannels,
        ),
    );
    const releasedMarketplaceKeys = new Set<string>(
      releasedMarketplaces(resolvedFeatureFlags({ orgId, isStaff })).map((marketplace) => marketplace.key),
    );
    const withReleasedMarketplaces: BusinessOverview = overview.marketplaceListings
      ? {
          ...overview,
          marketplaceListings: overview.marketplaceListings.filter((listings) =>
            releasedMarketplaceKeys.has(listings.marketplace),
          ),
        }
      : overview;
    const data: BusinessOverview = access.canViewCosts
      ? withReleasedMarketplaces
      : {
          ...withReleasedMarketplaces,
          sales: withoutSalesCosts(withReleasedMarketplaces.sales),
          ...(withReleasedMarketplaces.salesChannels
            ? {
                salesChannels: withReleasedMarketplaces.salesChannels.map((channel) => ({
                  ...channel,
                  revenue: null,
                })),
              }
            : {}),
        };
    return { success: true, data };
  });
});
