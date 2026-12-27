import {
  autoRepriceAlertSeenSchema,
  toAutoRepriceRun,
  type AutoRepriceRun,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import type { Transaction } from "../../db";
import { autoRepriceAlertViews, orgSettings } from "../../db/schema";
import {
  AUTO_REPRICE_ALERT_INVALID_RESULT,
  NO_AUTO_REPRICE_ALERT_RESULT,
} from "../../lib/constants/business";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery, readJson } from "./shared";

async function isAutoRepriceAlertEnabled(orgId: string, userId: string): Promise<boolean> {
  const isStaff = await isPlatformStaff(userId);
  return (
    isFeatureEnabled("autoRepriceAlerts", { orgId, isStaff }) &&
    isFeatureEnabled("priceChangeHistory", { orgId, isStaff })
  );
}

async function loadUnseenAutoRepriceRun(
  tx: Transaction,
  orgId: string,
  userId: string,
): Promise<AutoRepriceRun | null> {
  const [settings] = await tx
    .select({ lastAutoReprice: sql<unknown>`${orgSettings.sellConfig} -> 'lastAutoReprice'` })
    .from(orgSettings)
    .where(eq(orgSettings.orgId, orgId))
    .limit(1);
  const run = toAutoRepriceRun(settings?.lastAutoReprice);
  if (!run || run.changedCount === 0) return null;
  const [view] = await tx
    .select({ seenRepricedAt: autoRepriceAlertViews.seenRepricedAt })
    .from(autoRepriceAlertViews)
    .where(and(eq(autoRepriceAlertViews.userId, userId), eq(autoRepriceAlertViews.orgId, orgId)))
    .limit(1);
  return view && view.seenRepricedAt.getTime() >= Date.parse(run.repricedAt) ? null : run;
}

export const autoRepriceAlertRoute = new Hono<AppEnv>()
  .get("/auto-reprice-alert", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const userId = c.get("userId");
    if (!(await isAutoRepriceAlertEnabled(orgId, userId))) return c.json(NO_AUTO_REPRICE_ALERT_RESULT);
    return businessQuery(c, async (tx, access) => {
      if (access.isLocked || !access.canViewPriceReviews) return NO_AUTO_REPRICE_ALERT_RESULT;
      return { success: true, data: await loadUnseenAutoRepriceRun(tx, orgId, userId) };
    });
  })
  .post("/auto-reprice-alert/seen", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const parsed = autoRepriceAlertSeenSchema.safeParse(await readJson(c));
    if (!parsed.success) return c.json(AUTO_REPRICE_ALERT_INVALID_RESULT, 400);
    const orgId = c.get("orgId");
    const userId = c.get("userId");
    const seenRepricedAt = new Date(parsed.data.repricedAt);
    return businessQuery(c, async (tx) => {
      await tx
        .insert(autoRepriceAlertViews)
        .values({ userId, orgId, seenRepricedAt })
        .onConflictDoUpdate({
          target: [autoRepriceAlertViews.userId, autoRepriceAlertViews.orgId],
          set: {
            seenRepricedAt: sql`GREATEST(${autoRepriceAlertViews.seenRepricedAt}, excluded.seen_repriced_at)`,
          },
        });
      return NO_AUTO_REPRICE_ALERT_RESULT;
    });
  });
