import { PRICES_CHANGED_EVENT } from "@magic-vault/shared";
import { backgroundWorkDb } from "../db";
import { loadSellPriceConfig } from "./card-pricing";
import { snapshotTrackedCollectionValues } from "./collection-value-snapshots";
import { PRICE_SYNC_FOLLOW_UP_RETRY_AFTER_MS } from "./constants/price-sync-follow-up";
import { getWebUrl } from "./constants/urls";
import { reportServerError } from "./error-reporting";
import type {
  PriceSyncFollowUp,
  PriceSyncFollowUps,
  PricesSyncedAcceptance,
} from "./interfaces/price-sync-follow-up";
import { whenPlanConfigIsLoaded } from "./plan-config";
import { createPriceSyncFollowUpLoop } from "./price-sync-follow-up-loop";
import {
  loadPriceSyncFollowUpStatus,
  markFollowUpRepriced,
  msUntilPricesSyncedIsAccepted,
  queuePriceSyncFollowUps,
  saveRepricedPage,
} from "./price-sync-follow-up-queue";
import { checkOrgPriceWarningsAfterPriceSync } from "./price-warnings";
import { autoRepriceOrg } from "./reprice";
import { emitToOrg } from "./session-stream";

async function repriceAndCheckWarnings(followUp: PriceSyncFollowUp): Promise<void> {
  const { orgId } = followUp;
  let hasChanges = false;
  try {
    const config = await loadSellPriceConfig(backgroundWorkDb, orgId);
    if (config.autoRepriceAfterPriceSync && !followUp.repricedAt) {
      const summary = await autoRepriceOrg(orgId, {
        earlier: { changedCount: followUp.repricedCardCount, valueChange: followUp.repricedValueChange },
        onPageRepriced: async (runner, page) => {
          hasChanges ||= page.changedCount > 0 || page.heldCount > 0;
          if (page.changedCount > 0) await saveRepricedPage(runner, followUp, page);
        },
        onRepriced: (runner) => markFollowUpRepriced(runner, followUp),
      });
      hasChanges ||= (summary?.changedCount ?? 0) > 0;
    }
    hasChanges = (await checkOrgPriceWarningsAfterPriceSync(orgId)) > 0 || hasChanges;
  } finally {
    if (hasChanges) {
      emitToOrg(orgId, "collections_changed", {});
      emitToOrg(orgId, PRICES_CHANGED_EVENT, {});
    }
  }
}

async function followUpOrg(followUp: PriceSyncFollowUp): Promise<void> {
  const [valueSnapshot] = await Promise.allSettled([snapshotTrackedCollectionValues(followUp.orgId)]);
  await repriceAndCheckWarnings(followUp);
  if (valueSnapshot.status === "rejected") throw valueSnapshot.reason;
}

export function createPriceSyncFollowUps(ranBy: string): PriceSyncFollowUps {
  const loop = createPriceSyncFollowUpLoop({
    database: backgroundWorkDb,
    serverUrl: ranBy,
    retryAfterMs: PRICE_SYNC_FOLLOW_UP_RETRY_AFTER_MS,
    whenReady: whenPlanConfigIsLoaded,
    runOrg: followUpOrg,
    reportError: reportServerError,
  });
  return {
    start: loop.start,
    whenIdle: loop.whenIdle,
    queue: async (pricesSyncedAt) => {
      const queuedOrgCount = await queuePriceSyncFollowUps(backgroundWorkDb, ranBy, pricesSyncedAt);
      loop.start();
      return queuedOrgCount;
    },
    status: () => loadPriceSyncFollowUpStatus(backgroundWorkDb, ranBy),
  };
}

const serverFollowUps = createPriceSyncFollowUps(getWebUrl());

export const startPriceSyncFollowUps = serverFollowUps.start;
export const priceSyncFollowUpStatus = serverFollowUps.status;

export async function followUpOnSyncedPrices(pricesSyncedAt: Date): Promise<PricesSyncedAcceptance> {
  const retryAfterMs = await msUntilPricesSyncedIsAccepted(backgroundWorkDb, getWebUrl(), pricesSyncedAt);
  if (retryAfterMs > 0) return { isAccepted: false, retryAfterMs };
  return { isAccepted: true, queuedOrgCount: await serverFollowUps.queue(pricesSyncedAt) };
}
