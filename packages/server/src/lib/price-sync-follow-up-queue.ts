import type { PriceSyncFollowUpStatus } from "@magic-vault/shared";
import { and, asc, desc, eq, isNotNull, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { orgSettings, priceSyncFollowUps } from "../db/schema";
import { orgsWithTrackedValuesSql } from "./collection-value-snapshots";
import {
  PRICES_SYNCED_MIN_INTERVAL_MS,
  PRICE_SYNC_FOLLOW_UP_MAX_ATTEMPTS,
} from "./constants/price-sync-follow-up";
import type {
  PriceSyncFollowUp,
  PriceSyncFollowUpDatabase,
  PriceSyncFollowUpRunner,
  RepricedPage,
} from "./interfaces/price-sync-follow-up";

const ORG_USES_NIGHTLY_PRICES = sql`(
  sell_config ->> 'autoRepriceAfterPriceSync' = 'true'
  OR sell_config -> 'priceWarnings' ->> 'isEnabled' = 'true'
)`;

function isUnfinishedOn(serverUrl: string): SQL | undefined {
  return and(
    eq(priceSyncFollowUps.serverUrl, serverUrl),
    isNull(priceSyncFollowUps.completedAt),
    isNull(priceSyncFollowUps.failedAt),
  );
}

function isSamePriceSync({ orgId, pricesSyncedAt }: PriceSyncFollowUp): SQL | undefined {
  return and(eq(priceSyncFollowUps.orgId, orgId), eq(priceSyncFollowUps.pricesSyncedAt, pricesSyncedAt));
}

export async function queuePriceSyncFollowUps(
  runner: PriceSyncFollowUpRunner,
  serverUrl: string,
  pricesSyncedAt: Date,
): Promise<number> {
  const result = await runner.execute(sql`
    INSERT INTO price_sync_follow_ups AS queued (org_id, prices_synced_at, server_url, queued_at)
    SELECT org_id, ${pricesSyncedAt.toISOString()}::timestamp, ${serverUrl}, ${new Date().toISOString()}::timestamp
    FROM (
      SELECT org_id FROM ${orgSettings} WHERE ${ORG_USES_NIGHTLY_PRICES}
      UNION
      (${orgsWithTrackedValuesSql()})
    ) orgs
    ON CONFLICT (org_id) DO UPDATE
    SET prices_synced_at = GREATEST(queued.prices_synced_at, excluded.prices_synced_at),
      server_url = excluded.server_url,
      queued_at = excluded.queued_at,
      attempts = 0,
      completed_at = NULL,
      failed_at = NULL,
      repriced_at = NULL,
      repriced_card_count = 0,
      repriced_value_change = 0
    WHERE queued.prices_synced_at < excluded.prices_synced_at OR queued.failed_at IS NOT NULL
    RETURNING org_id
  `);
  return result.rows.length;
}

export async function msUntilPricesSyncedIsAccepted(
  runner: PriceSyncFollowUpRunner,
  serverUrl: string,
  pricesSyncedAt: Date,
): Promise<number> {
  const [latest] = await runner
    .select({ pricesSyncedAt: priceSyncFollowUps.pricesSyncedAt, queuedAt: priceSyncFollowUps.queuedAt })
    .from(priceSyncFollowUps)
    .where(eq(priceSyncFollowUps.serverUrl, serverUrl))
    .orderBy(desc(priceSyncFollowUps.queuedAt))
    .limit(1);
  if (!latest || latest.pricesSyncedAt >= pricesSyncedAt) return 0;
  return Math.max(latest.queuedAt.getTime() + PRICES_SYNCED_MIN_INTERVAL_MS - Date.now(), 0);
}

export async function claimNextPriceSyncFollowUp(
  database: PriceSyncFollowUpDatabase,
  serverUrl: string,
  retryAfterMs: number,
): Promise<PriceSyncFollowUp | null> {
  return database.transaction(async (tx) => {
    const [next] = await tx
      .select({ orgId: priceSyncFollowUps.orgId })
      .from(priceSyncFollowUps)
      .where(
        and(
          isUnfinishedOn(serverUrl),
          or(
            isNull(priceSyncFollowUps.startedAt),
            lt(priceSyncFollowUps.startedAt, new Date(Date.now() - retryAfterMs)),
          ),
        ),
      )
      .orderBy(asc(priceSyncFollowUps.attempts), asc(priceSyncFollowUps.orgId))
      .limit(1)
      .for("update", { skipLocked: true });
    if (!next) return null;
    const [claimed] = await tx
      .update(priceSyncFollowUps)
      .set({ startedAt: new Date(), attempts: sql`${priceSyncFollowUps.attempts} + 1` })
      .where(eq(priceSyncFollowUps.orgId, next.orgId))
      .returning({
        orgId: priceSyncFollowUps.orgId,
        pricesSyncedAt: priceSyncFollowUps.pricesSyncedAt,
        attempts: priceSyncFollowUps.attempts,
        repricedAt: priceSyncFollowUps.repricedAt,
        repricedCardCount: priceSyncFollowUps.repricedCardCount,
        repricedValueChange: priceSyncFollowUps.repricedValueChange,
      });
    return claimed ?? null;
  });
}

export async function keepPriceSyncFollowUpClaimed(
  runner: PriceSyncFollowUpRunner,
  orgId: string,
): Promise<void> {
  await runner
    .update(priceSyncFollowUps)
    .set({ startedAt: new Date() })
    .where(eq(priceSyncFollowUps.orgId, orgId));
}

export async function saveRepricedPage(
  runner: PriceSyncFollowUpRunner,
  followUp: PriceSyncFollowUp,
  { changedCount, valueChange }: RepricedPage,
): Promise<void> {
  await runner
    .update(priceSyncFollowUps)
    .set({
      repricedCardCount: sql`${priceSyncFollowUps.repricedCardCount} + ${changedCount}::int`,
      repricedValueChange: sql`${priceSyncFollowUps.repricedValueChange} + ${valueChange}::double precision`,
    })
    .where(isSamePriceSync(followUp));
}

export async function markFollowUpRepriced(
  runner: PriceSyncFollowUpRunner,
  followUp: PriceSyncFollowUp,
): Promise<void> {
  await runner.update(priceSyncFollowUps).set({ repricedAt: new Date() }).where(isSamePriceSync(followUp));
}

export async function completePriceSyncFollowUp(
  runner: PriceSyncFollowUpRunner,
  followUp: PriceSyncFollowUp,
): Promise<void> {
  const isSameSync = sql`${priceSyncFollowUps.pricesSyncedAt} = ${followUp.pricesSyncedAt.toISOString()}::timestamp`;
  await runner
    .update(priceSyncFollowUps)
    .set({
      startedAt: null,
      completedAt: sql`CASE WHEN ${isSameSync} THEN ${new Date().toISOString()}::timestamp END`,
    })
    .where(eq(priceSyncFollowUps.orgId, followUp.orgId));
}

export async function failPriceSyncFollowUp(
  runner: PriceSyncFollowUpRunner,
  followUp: PriceSyncFollowUp,
): Promise<{ isGivenUp: boolean }> {
  const isGivenUp = followUp.attempts >= PRICE_SYNC_FOLLOW_UP_MAX_ATTEMPTS;
  const now = new Date();
  const [saved] = await runner
    .update(priceSyncFollowUps)
    .set({ startedAt: now, ...(isGivenUp ? { failedAt: now } : {}) })
    .where(isSamePriceSync(followUp))
    .returning({ orgId: priceSyncFollowUps.orgId });
  if (saved) return { isGivenUp };
  await runner
    .update(priceSyncFollowUps)
    .set({ startedAt: now })
    .where(eq(priceSyncFollowUps.orgId, followUp.orgId));
  return { isGivenUp: false };
}

export async function hasWaitingPriceSyncFollowUp(
  runner: PriceSyncFollowUpRunner,
  serverUrl: string,
): Promise<boolean> {
  const [waiting] = await runner
    .select({ orgId: priceSyncFollowUps.orgId })
    .from(priceSyncFollowUps)
    .where(and(isUnfinishedOn(serverUrl), isNotNull(priceSyncFollowUps.startedAt)))
    .limit(1);
  return !!waiting;
}

export async function loadPriceSyncFollowUpStatus(
  runner: PriceSyncFollowUpRunner,
  serverUrl: string,
): Promise<PriceSyncFollowUpStatus> {
  const [status] = await runner
    .select({
      waitingOrgCount: sql<number>`count(*) FILTER (WHERE ${priceSyncFollowUps.completedAt} IS NULL AND ${priceSyncFollowUps.failedAt} IS NULL)::int`,
      completedOrgCount: sql<number>`count(*) FILTER (WHERE ${priceSyncFollowUps.completedAt} IS NOT NULL)::int`,
      failedOrgCount: sql<number>`count(*) FILTER (WHERE ${priceSyncFollowUps.failedAt} IS NOT NULL)::int`,
      repricedCardCount: sql<number>`COALESCE(sum(${priceSyncFollowUps.repricedCardCount}), 0)::int`,
    })
    .from(priceSyncFollowUps)
    .where(
      and(
        eq(priceSyncFollowUps.serverUrl, serverUrl),
        sql`${priceSyncFollowUps.pricesSyncedAt} = (
          SELECT max(latest.prices_synced_at) FROM price_sync_follow_ups latest WHERE latest.server_url = ${serverUrl}
        )`,
      ),
    );
  return status!;
}
