import { Hono, type Context } from "hono";
import { authQuery } from "../../db";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { findCardsCollection, loadCollectionCopyCounts } from "./cards-query";

export async function isCollectionCopyRulesEnabledFor(c: Context<AppEnv>) {
  return isFeatureEnabled("collectionCopyRules", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export async function isSetCompletionEnabledFor(c: Context<AppEnv>) {
  return isFeatureEnabled("setCompletion", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export const collectionCardCopyCountsRoute = new Hono<AppEnv>().get(
  "/:guid/cards/copy-counts",
  requireAuth,
  requireOrg,
  async (c) => {
    const includesSetCards = await isSetCompletionEnabledFor(c);
    if (!includesSetCards && !(await isCollectionCopyRulesEnabledFor(c)))
      return c.json({ success: false, message: "Not found." }, 404);
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const collection = await findCardsCollection(
        tx,
        c.req.param("guid"),
        c.get("orgId"),
      );
      if (!collection)
        return { success: false, message: "Collection not found." };
      return {
        success: true,
        data: await loadCollectionCopyCounts(tx, collection.id, { includesSetCards }),
      };
    });
    return c.json(result);
  },
);
