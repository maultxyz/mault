import {
  repriceRequestSchema,
  repriceRevertRequestSchema,
  type RepriceSummary,
  type RevertedReprice,
} from "@magic-vault/shared";
import { randomUUID } from "node:crypto";
import { afterTransactionCommit } from "../../db/after-commit";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { sendPricesAfterRepriceInBackground } from "../../lib/marketplace-auto-price-updates";
import { findBulkJobForSubject } from "../../lib/bulk-jobs/jobs";
import { BulkJobStarter, isLargeBulkAction, runsQueuedOperations } from "../../lib/bulk-jobs/queue";
import { BULK_JOB_IN_PROGRESS_MESSAGE } from "../../lib/constants/bulk-jobs";
import { queueRepriceJob, queueRepriceUndoJob } from "../../lib/reprice-jobs";
import { isRepriceRunReverted, loadRepriceRunChangeIds, revertRepriceRun } from "../../lib/reprice-revert";
import {
  REPRICE_RUN_ALREADY_REVERTED_MESSAGE,
  REPRICE_RUN_NOT_FOUND_MESSAGE,
} from "../../lib/constants/reprice";
import { Hono, type Context } from "hono";
import { logActivity } from "../../lib/activity-log";
import { loadSellPriceConfig } from "../../lib/card-pricing";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
} from "../../lib/constants/business";
import { loadOrgPricing } from "../../lib/price-source";
import { loadRepriceCardIds, runReprice } from "../../lib/reprice";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery, pricingCurrency } from "./shared";

async function handleReprice(c: Context<AppEnv>, apply: boolean) {
  const parsed = repriceRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ success: false, message: "Invalid request." }, 400);
  }
  const { keepScanIds, canRunInBackground, ...scope } = parsed.data;
  const canQueue = apply && (await runsQueuedOperations(c, canRunInBackground));
  const jobs = new BulkJobStarter();
  const response = await businessQuery(c, async (tx, access, audit) => {
    if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
    if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
    const orgId = c.get("orgId");
    const pricing = await loadOrgPricing(tx, orgId);
    const config = await loadSellPriceConfig(tx, orgId);
    const isReviewEnabled = isFeatureEnabled("repriceReview", {
      orgId,
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    const runId = isReviewEnabled && apply ? randomUUID() : null;
    if (canQueue) {
      const cardIds = await loadRepriceCardIds(tx, orgId, scope);
      if (isLargeBulkAction(cardIds.length)) {
        const data: RepriceSummary = {
          currency: pricingCurrency(pricing),
          cardCount: cardIds.length,
          changedCount: 0,
          unmatchedCount: 0,
          totalBefore: 0,
          totalAfter: 0,
          ruleCounts: [],
          changes: [],
          isApplied: false,
          queuedJob: await queueRepriceJob(tx, c, jobs, {
            cardIds,
            pricing,
            config,
            isWholeOrg: !scope.collectionGuid && !scope.scanIds,
            keepScanIds: isReviewEnabled ? (keepScanIds ?? []) : [],
            runId,
          }),
        };
        return { success: true, data };
      }
    }
    const data = await runReprice(tx, orgId, pricing, config, scope, {
      apply,
      onlyUnpriced: false,
      changeSource: "reprice",
      audit,
      ...(runId ? { keptScanIds: new Set(keepScanIds ?? []), runId } : {}),
    });
    if (apply) afterTransactionCommit(tx, () => sendPricesAfterRepriceInBackground(orgId));
    if (apply && data.changedCount > 0) {
      await logActivity(audit, {
        action: "cards.repriced",
        summary: `${data.changedCount}`,
        details: {
          count: data.changedCount,
          totalBefore: data.totalBefore,
          totalAfter: data.totalAfter,
          currency: data.currency,
        },
      });
    }
    return { success: true, data };
  });
  jobs.startAfterCommit();
  return response;
}

export const repriceRoute = new Hono<AppEnv>()
  .post("/reprice/preview", requireAuth, requireOrg, markRequestAsReadOnly, (c) =>
    handleReprice(c, false),
  )
  .post("/reprice/apply", requireAuth, requireOrg, (c) => handleReprice(c, true))
  .post("/reprice/revert", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    if (!isFeatureEnabled("repriceReview", { orgId, isStaff: await isPlatformStaff(c.get("userId")) })) {
      return c.json({ success: false, message: REPRICE_RUN_NOT_FOUND_MESSAGE }, 404);
    }
    const parsed = repriceRevertRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ success: false, message: "Invalid request." }, 400);
    const { runId, canRunInBackground } = parsed.data;
    const canQueue = await runsQueuedOperations(c, canRunInBackground);
    const jobs = new BulkJobStarter();
    const response = await businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
      if (await findBulkJobForSubject(tx, orgId, runId, ["repriceUndo"])) {
        return { success: false, message: BULK_JOB_IN_PROGRESS_MESSAGE };
      }
      if (canQueue && !(await isRepriceRunReverted(tx, orgId, runId))) {
        const changeIds = await loadRepriceRunChangeIds(tx, orgId, runId);
        if (isLargeBulkAction(changeIds.length)) {
          const data: RevertedReprice = {
            revertedCount: 0,
            queuedJob: await queueRepriceUndoJob(tx, c, jobs, runId, changeIds),
          };
          return { success: true, data };
        }
      }
      const result = await revertRepriceRun(tx, audit, orgId, runId);
      if (result.status === "not-found") return { success: false, message: REPRICE_RUN_NOT_FOUND_MESSAGE };
      if (result.status === "already-reverted") {
        return { success: false, message: REPRICE_RUN_ALREADY_REVERTED_MESSAGE };
      }
      afterTransactionCommit(tx, () => sendPricesAfterRepriceInBackground(orgId));
      const data: RevertedReprice = { revertedCount: result.revertedCount };
      return { success: true, data };
    });
    jobs.startAfterCommit();
    return response;
  });
