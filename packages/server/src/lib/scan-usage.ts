import { and, eq, gte, sql } from "drizzle-orm";
import { singleStatementDb, type Transaction } from "../db";
import { orgDailyScanUsage } from "../db/schema";
import { UNMATCHED_SCANS_PER_ORG_DAILY_MAX } from "./constants/scan-save-limits";
import { planLimit } from "./plan-config";

export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function firstDayOfMonthUtc(): string {
  return `${new Date().toISOString().slice(0, 7)}-01`;
}

export function dailyScanLimitForPlan(plan: string | undefined): number | null {
  return planLimit(plan, "dailyScans");
}

export function dailyScanLimitMessage(limit: number | null): string {
  return `Daily scan limit reached (${limit ?? 0}/day). Higher plans allow more.`;
}

export async function consumeDailyScan(
  orgId: string,
  plan: string | undefined,
): Promise<boolean> {
  const limit = dailyScanLimitForPlan(plan);
  const rows = await singleStatementDb
    .insert(orgDailyScanUsage)
    .values({ orgId, day: todayUtc(), scanCount: 1 })
    .onConflictDoUpdate({
      target: [orgDailyScanUsage.orgId, orgDailyScanUsage.day],
      set: {
        scanCount: sql`${orgDailyScanUsage.scanCount} + 1`,
        updatedAt: new Date(),
      },
      setWhere:
        limit == null
          ? undefined
          : sql`${orgDailyScanUsage.scanCount} < ${limit}`,
    })
    .returning({ scanCount: orgDailyScanUsage.scanCount });
  return rows.length > 0;
}

export async function consumeDailyUnmatchedScan(orgId: string): Promise<boolean> {
  const rows = await singleStatementDb
    .insert(orgDailyScanUsage)
    .values({ orgId, day: todayUtc(), unmatchedScanCount: 1 })
    .onConflictDoUpdate({
      target: [orgDailyScanUsage.orgId, orgDailyScanUsage.day],
      set: {
        unmatchedScanCount: sql`${orgDailyScanUsage.unmatchedScanCount} + 1`,
        updatedAt: new Date(),
      },
      setWhere: sql`${orgDailyScanUsage.unmatchedScanCount} < ${UNMATCHED_SCANS_PER_ORG_DAILY_MAX}`,
    })
    .returning({ unmatchedScanCount: orgDailyScanUsage.unmatchedScanCount });
  return rows.length > 0;
}

export async function getScansToday(
  tx: Transaction,
  orgId: string,
): Promise<number> {
  const [row] = await tx
    .select({ scanCount: orgDailyScanUsage.scanCount })
    .from(orgDailyScanUsage)
    .where(
      and(
        eq(orgDailyScanUsage.orgId, orgId),
        eq(orgDailyScanUsage.day, todayUtc()),
      ),
    );
  return row?.scanCount ?? 0;
}

export async function getScansThisMonth(
  tx: Transaction,
  orgId: string,
): Promise<number> {
  const [row] = await tx
    .select({
      scanCount: sql<number>`coalesce(sum(${orgDailyScanUsage.scanCount}), 0)::int`,
    })
    .from(orgDailyScanUsage)
    .where(
      and(
        eq(orgDailyScanUsage.orgId, orgId),
        gte(orgDailyScanUsage.day, firstDayOfMonthUtc()),
      ),
    );
  return row?.scanCount ?? 0;
}
