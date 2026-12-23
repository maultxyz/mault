import { PRICES_CHANGED_EVENT, type PriceSyncFollowUpStatus } from "@magic-vault/shared";
import { db } from "../db";
import { loadSellPriceConfig } from "./card-pricing";
import { PRICE_SYNC_FOLLOW_UP_RETRY_AFTER_MS } from "./constants/price-sync-follow-up";
import { getWebUrl } from "./constants/urls";
import { reportServerError } from "./error-reporting";
import type { PriceSyncFollowUp } from "./interfaces/price-sync-follow-up";
import { whenPlanConfigIsLoaded } from "./plan-config";
import { createPriceSyncFollowUpLoop } from "./price-sync-follow-up-loop";
import {
  loadPriceSyncFollowUpStatus,
  markFollowUpRepriced,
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
    const config = await loadSellPriceConfig(db, orgId);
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

const followUpLoop = createPriceSyncFollowUpLoop({
  database: db,
  serverUrl: getWebUrl(),
  retryAfterMs: PRICE_SYNC_FOLLOW_UP_RETRY_AFTER_MS,
  whenReady: whenPlanConfigIsLoaded,
  runOrg: repriceAndCheckWarnings,
  reportError: reportServerError,
});

export const startPriceSyncFollowUps = followUpLoop.start;

export async function followUpOnSyncedPrices(pricesSyncedAt: Date): Promise<number> {
  const queuedOrgCount = await queuePriceSyncFollowUps(db, getWebUrl(), pricesSyncedAt);
  startPriceSyncFollowUps();
  return queuedOrgCount;
}

export function priceSyncFollowUpStatus(): Promise<PriceSyncFollowUpStatus> {
  return loadPriceSyncFollowUpStatus(db, getWebUrl());
}
