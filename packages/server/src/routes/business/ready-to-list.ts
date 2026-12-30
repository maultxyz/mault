import { markReadyToListRequestSchema, undoReadyToListRequestSchema } from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { BUSINESS_FORBIDDEN_RESULT, BUSINESS_UPGRADE_REQUIRED_RESULT } from "../../lib/constants/business";
import { READY_TO_LIST_INVALID_MESSAGE, READY_TO_LIST_UNAVAILABLE_MESSAGE } from "../../lib/constants/ready-to-list";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { markStockReadyToList, undoStockReadyToList } from "../../lib/ready-to-list";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { businessQuery, notFound, readJson } from "./shared";

async function isQuickListingEnabled(c: Context<AppEnv>): Promise<boolean> {
  const audience = { orgId: c.get("orgId"), isStaff: await isPlatformStaff(c.get("userId")) };
  return isFeatureEnabled("quickListing", audience) && isFeatureEnabled("marketplaceListings", audience);
}

export const readyToListRoute = new Hono<AppEnv>()
  .post("/ready-to-list", requireAuth, requireOrg, async (c) => {
    if (!(await isQuickListingEnabled(c))) return c.json(notFound(READY_TO_LIST_UNAVAILABLE_MESSAGE));
    const parsed = markReadyToListRequestSchema.safeParse(await readJson(c));
    if (!parsed.success) return c.json({ success: false, message: READY_TO_LIST_INVALID_MESSAGE }, 400);
    const { markedAt, ...scope } = parsed.data;
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageListings) return BUSINESS_FORBIDDEN_RESULT;
      const data = await markStockReadyToList(
        tx,
        audit,
        c.get("orgId"),
        scope,
        markedAt ? new Date(markedAt) : new Date(),
      );
      return { success: true, data };
    });
  })
  .post("/ready-to-list/undo", requireAuth, requireOrg, async (c) => {
    if (!(await isQuickListingEnabled(c))) return c.json(notFound(READY_TO_LIST_UNAVAILABLE_MESSAGE));
    const parsed = undoReadyToListRequestSchema.safeParse(await readJson(c));
    if (!parsed.success) return c.json({ success: false, message: READY_TO_LIST_INVALID_MESSAGE }, 400);
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageListings) return BUSINESS_FORBIDDEN_RESULT;
      const data = await undoStockReadyToList(tx, audit, c.get("orgId"), new Date(parsed.data.markedAt));
      return { success: true, data };
    });
  });
