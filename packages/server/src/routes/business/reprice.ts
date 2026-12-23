import {
  repriceRequestSchema,
  repriceRevertRequestSchema,
  type RevertedReprice,
} from "@magic-vault/shared";
import { randomUUID } from "node:crypto";
import { afterTransactionCommit } from "../../db/after-commit";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { sendPricesAfterRepriceInBackground } from "../../lib/marketplace-auto-price-updates";
import { revertRepriceRun } from "../../lib/reprice-revert";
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
import { runReprice } from "../../lib/reprice";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery } from "./shared";

async function handleReprice(c: Context<AppEnv>, apply: boolean) {
  const parsed = repriceRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ success: false, message: "Invalid request." }, 400);
  }
  const scope = parsed.data;
  return businessQuery(c, async (tx, access, audit) => {
    if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
    if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
    const orgId = c.get("orgId");
    const pricing = await loadOrgPricing(tx, orgId);
    const config = await loadSellPriceConfig(tx, orgId);
    const isReviewEnabled = isFeatureEnabled("repriceReview", {
      orgId,
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    const data = await runReprice(tx, orgId, pricing, config, scope, {
      apply,
      onlyUnpriced: false,
      changeSource: "reprice",
      audit,
      ...(isReviewEnabled && apply
        ? { keptScanIds: new Set(scope.keepScanIds ?? []), runId: randomUUID() }
        : {}),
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
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
      const result = await revertRepriceRun(tx, audit, orgId, parsed.data.runId);
      if (result.status === "not-found") return { success: false, message: REPRICE_RUN_NOT_FOUND_MESSAGE };
      if (result.status === "already-reverted") {
        return { success: false, message: REPRICE_RUN_ALREADY_REVERTED_MESSAGE };
      }
      afterTransactionCommit(tx, () => sendPricesAfterRepriceInBackground(orgId));
      const data: RevertedReprice = { revertedCount: result.revertedCount };
      return { success: true, data };
    });
  });
