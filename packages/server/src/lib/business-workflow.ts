import {
  BUSINESS_OVERVIEW_RECENT_SALES,
  type BusinessAccess,
  type BusinessOverview,
  type BusinessOverviewBought,
  type BusinessOverviewPricingWork,
  type BusinessOverviewRecentSale,
  type BusinessOverviewWorkflow,
  type MarketplaceKey,
} from "@magic-vault/shared";
import { desc, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { cardSales } from "../db/schema";
import { overviewWindowStartSql } from "./business-workflow-sales";
import type {
  BoughtRow,
  BusinessWorkflowInput,
  BusinessWorkflowParts,
} from "./interfaces/business-overview";
import { countStockRemovalsByMarketplace } from "./marketplace-sync/stock-removals";
import { loadPriceWarningSummary } from "./price-warnings";
import { loadPricingAttentionCounts } from "./pricing-attention";
import { toSoldSalesChannel } from "./sales-channels";

function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

export function sellThroughPercent(soldCardCount: number, stockCardCount: number): number | null {
  const cardCount = soldCardCount + stockCardCount;
  return cardCount > 0 ? roundToTenth((soldCardCount / cardCount) * 100) : null;
}

export async function loadPricingWork(
  tx: Transaction,
  orgId: string,
  {
    includesPricingAttention,
    includesPriceWarnings,
  }: Pick<BusinessWorkflowParts, "includesPricingAttention" | "includesPriceWarnings">,
): Promise<BusinessOverviewPricingWork | null> {
  if (!includesPricingAttention && !includesPriceWarnings) return null;
  const attention = includesPricingAttention
    ? await loadPricingAttentionCounts(tx, orgId, ["held", "noPrice"])
    : null;
  return {
    noPriceCardCount: attention?.noPrice ?? 0,
    heldPriceCardCount: attention?.held ?? 0,
    priceWarningCardCount: includesPriceWarnings ? (await loadPriceWarningSummary(tx, orgId)).count : 0,
  };
}

export async function loadTakeDownCardCount(
  tx: Transaction,
  orgId: string,
  marketplaces: MarketplaceKey[],
): Promise<number> {
  if (marketplaces.length === 0) return 0;
  const counts = await countStockRemovalsByMarketplace(tx, orgId);
  return marketplaces.reduce((sum, marketplace) => sum + (counts.get(marketplace) ?? 0), 0);
}

export async function loadBought(
  tx: Transaction,
  orgId: string,
  currency: string,
): Promise<{ bought: BusinessOverviewBought; averageDaysToSell: number | null }> {
  const { rows } = await tx.execute<BoughtRow>(sql`
    SELECT
      count(*)::int AS intake_count,
      COALESCE(sum(il.card_count), 0)::int AS card_count,
      sum(il.paid_total) FILTER (WHERE il.currency = ${currency}) AS paid_total,
      (
        SELECT avg(GREATEST(EXTRACT(EPOCH FROM (cs.sold_at - sold_lot.accepted_at)), 0) / 86400)
        FROM card_sales cs
        JOIN intake_lots sold_lot ON sold_lot.id = cs.intake_lot_id
        WHERE cs.org_id = ${orgId}
          AND cs.sold_at >= ${overviewWindowStartSql()}
          AND sold_lot.org_id = ${orgId}
          AND sold_lot.status = 'accepted'
          AND sold_lot.is_deleted = false
      ) AS days_to_sell
    FROM intake_lots il
    WHERE il.org_id = ${orgId}
      AND il.status = 'accepted'
      AND il.is_deleted = false
      AND il.accepted_at >= ${overviewWindowStartSql()}
  `);
  const row = rows[0]!;
  return {
    bought: {
      intakeCount: row.intake_count,
      cardCount: row.card_count,
      paidTotal: Math.round(Number(row.paid_total ?? 0) * 100) / 100,
    },
    averageDaysToSell: row.days_to_sell == null ? null : roundToTenth(Number(row.days_to_sell)),
  };
}

export async function loadRecentSales(
  tx: Transaction,
  orgId: string,
  includesSalesChannels: boolean,
): Promise<BusinessOverviewRecentSale[]> {
  const rows = await tx
    .select({
      guid: cardSales.guid,
      cardName: cardSales.cardName,
      setCode: cardSales.setCode,
      collectorNumber: cardSales.collectorNumber,
      isFoil: cardSales.isFoil,
      condition: cardSales.condition,
      salePrice: cardSales.salePrice,
      currency: cardSales.currency,
      salesChannel: cardSales.salesChannel,
      soldAt: cardSales.soldAt,
    })
    .from(cardSales)
    .where(eq(cardSales.orgId, orgId))
    .orderBy(desc(cardSales.soldAt), desc(cardSales.id))
    .limit(BUSINESS_OVERVIEW_RECENT_SALES);
  return rows.map((row) => ({
    ...row,
    guid: row.guid!,
    salesChannel: includesSalesChannels ? toSoldSalesChannel(row.salesChannel) : null,
    soldAt: row.soldAt.toISOString(),
  }));
}

export async function loadBusinessWorkflow(
  tx: Transaction,
  orgId: string,
  input: BusinessWorkflowInput,
): Promise<BusinessOverviewWorkflow> {
  const { sales, previousSales } = input.salesWindows;
  return {
    ...input.stock,
    pricing: await loadPricingWork(tx, orgId, input),
    takeDownCardCount: await loadTakeDownCardCount(tx, orgId, input.takeDownMarketplaces),
    ...(await loadBought(tx, orgId, input.currency)),
    previousSales,
    sellThroughPercent: sellThroughPercent(sales.cardCount, input.stock.stockCardCount),
    recentSales: await loadRecentSales(tx, orgId, input.includesSalesChannels),
  };
}

export function businessOverviewWithoutSales(overview: BusinessOverview): BusinessOverview {
  return {
    ...overview,
    salesChannels: undefined,
    areSalesHidden: true,
    sales: {
      cardCount: 0,
      total: null,
      costOfSold: null,
      profit: null,
      costedCount: 0,
      currency: overview.sales.currency,
      history: overview.sales.history.map((day) => ({ ...day, cardCount: 0, revenue: null })),
    },
    ...(overview.workflow
      ? {
          workflow: {
            ...overview.workflow,
            previousSales: { cardCount: 0, total: null, profit: null },
            sellThroughPercent: null,
            averageDaysToSell: null,
            recentSales: [],
          },
        }
      : {}),
  };
}

export function businessWorkflowForAccess(
  workflow: BusinessOverviewWorkflow,
  { canManagePricing, canViewCosts }: Pick<BusinessAccess, "canManagePricing" | "canViewCosts">,
): BusinessOverviewWorkflow {
  const visible = canManagePricing ? workflow : { ...workflow, pricing: null };
  if (canViewCosts) return visible;
  return {
    ...visible,
    bought: { ...visible.bought, paidTotal: null },
    previousSales: { ...visible.previousSales, total: null, profit: null },
    recentSales: visible.recentSales.map((sale) => ({ ...sale, salePrice: null })),
  };
}
