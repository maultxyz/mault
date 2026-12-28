import { listedCardsQuerySchema, releasedMarketplaces } from "@magic-vault/shared";
import { Hono } from "hono";
import { isBusinessWorkflowEnabled } from "../../lib/business-workflow-flag";
import { BUSINESS_UPGRADE_REQUIRED_RESULT } from "../../lib/constants/business";
import { isFeatureEnabled, resolvedFeatureFlags } from "../../lib/feature-flags";
import { loadListedCardsPage } from "../../lib/listed-cards";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { businessQuery } from "./shared";

export const listedCardsRoute = new Hono<AppEnv>().get("/listed-cards", requireAuth, requireOrg, async (c) => {
  const orgId = c.get("orgId");
  const audience = { orgId, isStaff: await isPlatformStaff(c.get("userId")) };
  const isEnabled = (await isBusinessWorkflowEnabled(c)) && isFeatureEnabled("marketplaceListings", audience);
  const marketplaces = releasedMarketplaces(resolvedFeatureFlags(audience)).map((marketplace) => marketplace.key);
  const query = listedCardsQuerySchema.parse({
    search: c.req.query("search"),
    marketplace: c.req.query("marketplace") ?? null,
    collectionGuid: c.req.query("collection") ?? null,
    sort: c.req.query("sort"),
    page: c.req.query("page"),
  });
  return businessQuery(c, async (tx, access) => {
    if (access.isLocked || !isEnabled) return BUSINESS_UPGRADE_REQUIRED_RESULT;
    return { success: true, data: await loadListedCardsPage(tx, orgId, query, marketplaces) };
  });
});
