import {
  PRICE_SYNC_QUEUE_STATUSES,
  type PriceSyncQueueEntry,
  type PriceSyncQueueStatus,
} from "@magic-vault/shared";
import { asc, desc, sql } from "drizzle-orm";
import { priceSyncFollowUps } from "../db/schema";
import { PRICE_SYNC_FOLLOW_UP_RETRY_AFTER_MS } from "./constants/price-sync-follow-up";
import type { PriceSyncFollowUpRunner } from "./interfaces/price-sync-follow-up";

function priceSyncQueueStatusSql() {
  const claimedSince = new Date(Date.now() - PRICE_SYNC_FOLLOW_UP_RETRY_AFTER_MS).toISOString();
  return sql<PriceSyncQueueStatus>`CASE
    WHEN ${priceSyncFollowUps.failedAt} IS NOT NULL THEN 'failed'
    WHEN ${priceSyncFollowUps.completedAt} IS NOT NULL THEN 'finished'
    WHEN ${priceSyncFollowUps.startedAt} > ${claimedSince}::timestamp THEN 'running'
    ELSE 'waiting'
  END`;
}

export async function countPriceSyncQueue(
  runner: PriceSyncFollowUpRunner,
): Promise<Record<PriceSyncQueueStatus, number>> {
  const rows = await runner
    .select({ status: priceSyncQueueStatusSql(), count: sql<number>`count(*)::int` })
    .from(priceSyncFollowUps)
    .groupBy(sql`1`);
  const counts = { failed: 0, running: 0, waiting: 0, finished: 0 };
  for (const { status, count } of rows) counts[status] = count;
  return counts;
}

export async function listPriceSyncQueue(
  runner: PriceSyncFollowUpRunner,
  maxRows: number,
): Promise<Omit<PriceSyncQueueEntry, "orgName">[]> {
  const status = priceSyncQueueStatusSql();
  const statusOrder = `{${PRICE_SYNC_QUEUE_STATUSES.join(",")}}`;
  const rows = await runner
    .select({
      orgId: priceSyncFollowUps.orgId,
      status,
      attempts: priceSyncFollowUps.attempts,
      repricedCardCount: priceSyncFollowUps.repricedCardCount,
      pricesSyncedAt: priceSyncFollowUps.pricesSyncedAt,
      completedAt: priceSyncFollowUps.completedAt,
      failedAt: priceSyncFollowUps.failedAt,
    })
    .from(priceSyncFollowUps)
    .orderBy(
      sql`array_position(${statusOrder}::text[], ${status})`,
      desc(priceSyncFollowUps.pricesSyncedAt),
      asc(priceSyncFollowUps.orgId),
    )
    .limit(maxRows);
  return rows.map(({ completedAt, failedAt, pricesSyncedAt, ...row }) => ({
    ...row,
    pricesSyncedAt: pricesSyncedAt.toISOString(),
    endedAt: (failedAt ?? completedAt)?.toISOString() ?? null,
  }));
}
