import { and, asc, eq, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "../db";
import { orgSettings, priceSyncFollowUps } from "../db/schema";
import { loadSellPriceConfig } from "./card-pricing";
import {
  PRICE_SYNC_FOLLOW_UP_HEARTBEAT_MS,
  PRICE_SYNC_FOLLOW_UP_MAX_ATTEMPTS,
  PRICE_SYNC_FOLLOW_UP_STALE_AFTER_MS,
} from "./constants/price-sync-follow-up";
import type { PriceSyncFollowUp } from "./interfaces/price-sync-follow-up";
import { checkOrgPriceWarningsAfterPriceSync } from "./price-warnings";
import { autoRepriceOrg } from "./reprice";
import { emitToOrg } from "./session-stream";

let isRunning = false;
let isRequestedAgain = false;
let staleFollowUpTimer: ReturnType<typeof setTimeout> | null = null;

const isUnfinished = and(
  isNull(priceSyncFollowUps.completedAt),
  lt(priceSyncFollowUps.attempts, PRICE_SYNC_FOLLOW_UP_MAX_ATTEMPTS),
);

export async function queuePriceSyncFollowUps(pricesSyncedAt: Date): Promise<number> {
  const result = await db.execute(sql`
    INSERT INTO ${priceSyncFollowUps} (org_id, prices_synced_at)
    SELECT org_id, ${pricesSyncedAt.toISOString()}::timestamp
    FROM ${orgSettings}
    WHERE sell_config ->> 'autoRepriceAfterPriceSync' = 'true'
      OR sell_config -> 'priceWarnings' ->> 'isEnabled' = 'true'
    ON CONFLICT (org_id) DO UPDATE
    SET prices_synced_at = excluded.prices_synced_at, attempts = 0, completed_at = NULL
    WHERE price_sync_follow_ups.prices_synced_at < excluded.prices_synced_at
  `);
  return result.rowCount ?? 0;
}

async function claimNextFollowUp(): Promise<PriceSyncFollowUp | null> {
  return db.transaction(async (tx) => {
    const [next] = await tx
      .select({ orgId: priceSyncFollowUps.orgId })
      .from(priceSyncFollowUps)
      .where(
        and(
          isUnfinished,
          or(
            isNull(priceSyncFollowUps.startedAt),
            lt(priceSyncFollowUps.startedAt, new Date(Date.now() - PRICE_SYNC_FOLLOW_UP_STALE_AFTER_MS)),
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
      });
    return claimed ?? null;
  });
}

async function repriceAndCheckWarnings(orgId: string): Promise<void> {
  const config = await loadSellPriceConfig(db, orgId);
  if (config.autoRepriceAfterPriceSync) await autoRepriceOrg(orgId);
  await checkOrgPriceWarningsAfterPriceSync(orgId);
}

async function runFollowUp({ orgId, pricesSyncedAt, attempts }: PriceSyncFollowUp): Promise<void> {
  const heartbeat = setInterval(() => {
    void db
      .update(priceSyncFollowUps)
      .set({ startedAt: new Date() })
      .where(eq(priceSyncFollowUps.orgId, orgId))
      .catch((error: unknown) => console.error("[price-follow-up] Heartbeat failed for org", orgId, error));
  }, PRICE_SYNC_FOLLOW_UP_HEARTBEAT_MS);
  let isDone = false;
  try {
    await repriceAndCheckWarnings(orgId);
    isDone = true;
  } catch (error) {
    console.error(
      `[price-follow-up] Attempt ${attempts} of ${PRICE_SYNC_FOLLOW_UP_MAX_ATTEMPTS} failed for org`,
      orgId,
      error,
    );
  } finally {
    clearInterval(heartbeat);
    emitToOrg(orgId, "collections_changed", {});
  }
  await db
    .update(priceSyncFollowUps)
    .set({
      startedAt: null,
      ...(isDone
        ? {
            completedAt: sql`CASE WHEN ${priceSyncFollowUps.pricesSyncedAt} = ${pricesSyncedAt.toISOString()}::timestamp THEN ${new Date().toISOString()}::timestamp END`,
          }
        : {}),
    })
    .where(eq(priceSyncFollowUps.orgId, orgId));
}

async function scheduleStaleFollowUps(): Promise<void> {
  if (staleFollowUpTimer) return;
  const [startedElsewhere] = await db
    .select({ orgId: priceSyncFollowUps.orgId })
    .from(priceSyncFollowUps)
    .where(and(isUnfinished, isNotNull(priceSyncFollowUps.startedAt)))
    .limit(1);
  if (!startedElsewhere) return;
  staleFollowUpTimer = setTimeout(() => {
    staleFollowUpTimer = null;
    startPriceSyncFollowUps();
  }, PRICE_SYNC_FOLLOW_UP_STALE_AFTER_MS);
  staleFollowUpTimer.unref();
}

export async function runPriceSyncFollowUps(): Promise<number> {
  let followUpCount = 0;
  for (;;) {
    isRequestedAgain = false;
    const followUp = await claimNextFollowUp();
    if (followUp) {
      await runFollowUp(followUp);
      followUpCount += 1;
    } else if (!isRequestedAgain) {
      break;
    }
  }
  await scheduleStaleFollowUps();
  return followUpCount;
}

export function startPriceSyncFollowUps(): void {
  if (isRunning) {
    isRequestedAgain = true;
    return;
  }
  isRunning = true;
  void runPriceSyncFollowUps()
    .then((followUpCount) => {
      if (followUpCount > 0) console.info(`[price-follow-up] Finished ${followUpCount} organization runs.`);
    })
    .catch((error: unknown) => console.error("[price-follow-up] Stopped early", error))
    .finally(() => {
      isRunning = false;
      if (isRequestedAgain) startPriceSyncFollowUps();
    });
}
