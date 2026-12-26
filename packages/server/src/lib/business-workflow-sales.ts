import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  type BusinessOverviewSales,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { cardSales } from "../db/schema";
import type { BusinessSalesWindows, DailySalesRow } from "./interfaces/business-overview";

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function overviewWindowStartSql(dayCount: number = BUSINESS_OVERVIEW_SALES_DAYS): SQL {
  return sql`(date_trunc('day', now() AT TIME ZONE 'UTC') - make_interval(days => ${dayCount - 1}::int))`;
}

export function summarizeDailySales(rows: DailySalesRow[], currency: string): BusinessOverviewSales {
  const history = rows.map((row) => ({
    day: row.day,
    cardCount: Number(row.card_count),
    revenue: roundMoney(Number(row.revenue ?? 0)),
  }));
  const costOfSold = roundMoney(rows.reduce((sum, row) => sum + Number(row.cost_of_sold ?? 0), 0));
  const costedRevenue = rows.reduce((sum, row) => sum + Number(row.costed_revenue ?? 0), 0);
  return {
    cardCount: history.reduce((sum, day) => sum + day.cardCount, 0),
    total: roundMoney(history.reduce((sum, day) => sum + day.revenue, 0)),
    costOfSold,
    profit: roundMoney(costedRevenue - costOfSold),
    costedCount: rows.reduce((sum, row) => sum + Number(row.costed_count ?? 0), 0),
    currency,
    history,
  };
}

export async function loadSalesWindows(
  tx: Transaction,
  orgId: string,
  currency: string,
  { includesPreviousWindow }: { includesPreviousWindow: boolean },
): Promise<BusinessSalesWindows> {
  const dayCount = BUSINESS_OVERVIEW_SALES_DAYS * (includesPreviousWindow ? 2 : 1);
  const isInCurrency = sql`${cardSales.currency} = ${currency}`;
  const isCosted = sql`${isInCurrency} AND ${cardSales.acquisitionCost} IS NOT NULL AND ${cardSales.salePrice} IS NOT NULL`;
  const { rows } = await tx.execute<DailySalesRow>(sql`
    SELECT
      to_char(sales_day.day, 'YYYY-MM-DD') AS day,
      count(${cardSales.id})::int AS card_count,
      sum(${cardSales.salePrice}) FILTER (WHERE ${isInCurrency}) AS revenue,
      sum(${cardSales.acquisitionCost}) FILTER (WHERE ${isCosted}) AS cost_of_sold,
      sum(${cardSales.salePrice}) FILTER (WHERE ${isCosted}) AS costed_revenue,
      count(${cardSales.id}) FILTER (WHERE ${isCosted})::int AS costed_count
    FROM generate_series(
      ${overviewWindowStartSql(dayCount)},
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
  const { cardCount, total, profit } = summarizeDailySales(rows.slice(0, -BUSINESS_OVERVIEW_SALES_DAYS), currency);
  return {
    sales: summarizeDailySales(rows.slice(-BUSINESS_OVERVIEW_SALES_DAYS), currency),
    previousSales: { cardCount, total, profit },
  };
}
