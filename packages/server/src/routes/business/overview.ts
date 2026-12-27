import {
  BUSINESS_OVERVIEW_LATEST_ITEMS,
  cardReservationGroupStage,
  groupCardReservationsByRequest,
  releasedMarketplaces,
  type BusinessAccess,
  type BusinessOverview,
  type BusinessOverviewReservations,
  type BusinessOverviewSales,
  type BusinessOverviewSalesChannel,
  type FeatureFlagKey,
} from "@magic-vault/shared";
import { and, desc, eq, sql } from "drizzle-orm";
import { isEmployeeTitlesEnabled } from "../../lib/business-access";
import { bulkJobForSubjectSql } from "../../lib/bulk-jobs/jobs";
import { Hono } from "hono";
import type { Transaction } from "../../db";
import { cardSales, collectionCards, fulfilmentOrders, intakeLots } from "../../db/schema";
import {
  BUSINESS_OVERVIEW_CACHE_MAX_ENTRIES,
  BUSINESS_OVERVIEW_CACHE_TTL_MS,
} from "../../lib/constants/business-overview";
import type { BusinessOverviewParts } from "../../lib/interfaces/business-overview";
import {
  businessOverviewWithoutSales,
  businessWorkflowForAccess,
  loadBusinessWorkflow,
} from "../../lib/business-workflow";
import { loadSalesWindows, overviewWindowStartSql } from "../../lib/business-workflow-sales";
import { loadInventoryOverview } from "../../lib/business-workflow-stock";
import { createOrgReadCache } from "../../lib/org-read-cache";
import { listOwnerCardReservations } from "../../lib/card-reservations";
import { isOrderReadyToComplete, summarizeOrder, toOrderLines } from "../../lib/orders";
import { loadOrgPricing } from "../../lib/price-source";
import { isFeatureEnabled, resolvedFeatureFlags } from "../../lib/feature-flags";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { businessQuery, pricingCurrency } from "./shared";
import { toSoldSalesChannel } from "../../lib/sales-channels";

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

async function loadSalesChannelsOverview(
  tx: Transaction,
  orgId: string,
  currency: string,
): Promise<BusinessOverviewSalesChannel[]> {
  const result = await tx.execute(sql`
    SELECT
      ${cardSales.salesChannel} AS channel,
      count(${cardSales.id})::int AS card_count,
      count(DISTINCT COALESCE(${cardSales.orderId}::text, ${cardSales.guid}::text))::int AS order_count,
      sum(${cardSales.salePrice}) FILTER (WHERE ${cardSales.currency} = ${currency}) AS revenue
    FROM ${cardSales}
    WHERE ${cardSales.orgId} = ${orgId}
      AND ${cardSales.soldAt} >= ${overviewWindowStartSql()}
    GROUP BY ${cardSales.salesChannel}
  `);
  const byChannel = new Map<string, BusinessOverviewSalesChannel>();
  for (const row of result.rows as {
    channel: string | null;
    card_count: number;
    order_count: number;
    revenue: string | number | null;
  }[]) {
    const channel = toSoldSalesChannel(row.channel);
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
  { includesReservations, includesMarketplaceListings, includesSalesChannels, workflow }: BusinessOverviewParts,
): Promise<BusinessOverview> {
  const currency = pricingCurrency(await loadOrgPricing(tx, orgId));
  const salesWindows = await loadSalesWindows(tx, orgId, currency, { includesPreviousWindow: !!workflow });
  const inventory =
    includesMarketplaceListings || workflow ? await loadInventoryOverview(tx, orgId) : null;
  return {
    intake: await loadIntakeOverview(tx, orgId),
    picks: await loadPicksOverview(tx, orgId, true),
    reservations: includesReservations ? await loadReservationsOverview(tx, orgId) : null,
    sales: salesWindows.sales,
    ...(includesMarketplaceListings ? inventory?.marketplaces : {}),
    ...(includesSalesChannels ? { salesChannels: await loadSalesChannelsOverview(tx, orgId, currency) } : {}),
    ...(workflow && inventory
      ? {
          workflow: await loadBusinessWorkflow(tx, orgId, {
            ...workflow,
            currency,
            stock: inventory.stock,
            salesWindows,
            includesSalesChannels,
          }),
        }
      : {}),
  };
}

function overviewParts(orgId: string, isStaff: boolean, access: BusinessAccess): BusinessOverviewParts {
  const isEnabled = (key: FeatureFlagKey) => isFeatureEnabled(key, { orgId, isStaff });
  const includesMarketplaceListings = isEnabled("marketplaceListings");
  return {
    includesReservations: access.canManageReservations,
    includesMarketplaceListings,
    includesSalesChannels: isEnabled("salesChannels"),
    workflow: isEnabled("businessWorkflow")
      ? {
          includesPricingAttention:
            !access.isLocked && isEnabled("pricingPipeline") && isEnabled("priceChangeApprovals"),
          includesPriceWarnings: !access.isLocked && isEnabled("priceWarnings"),
          takeDownMarketplaces:
            includesMarketplaceListings && isEnabled("marketplaceSync")
              ? releasedMarketplaces(resolvedFeatureFlags({ orgId, isStaff })).map(({ key }) => key)
              : [],
        }
      : null,
  };
}

export const overviewRoute = new Hono<AppEnv>().get("/overview", requireAuth, requireOrg, async (c) => {
  const isStaff = await isPlatformStaff(c.get("userId"));
  return businessQuery(c, async (tx, access) => {
    const orgId = c.get("orgId");
    const parts = overviewParts(orgId, isStaff, access);
    const hidesSales = !access.canViewSales && (await isEmployeeTitlesEnabled(orgId, c.get("userId")));
    const overview = await businessOverviewCache.get(orgId, JSON.stringify(parts), () =>
      loadBusinessOverview(tx, orgId, parts),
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
    const visibleData = hidesSales ? businessOverviewWithoutSales(data) : data;
    return {
      success: true,
      data: visibleData.workflow
        ? { ...visibleData, workflow: businessWorkflowForAccess(visibleData.workflow, access) }
        : visibleData,
    };
  });
});
