import {
  releasedMarketplaces,
  type MarketplaceKey,
  type MarketplacePriceUpdateResult,
  type MarketplacePriceUpdates,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { loadBusinessAccess } from "../../lib/business-access";
import { BUSINESS_FORBIDDEN_RESULT, BUSINESS_UPGRADE_REQUIRED_RESULT } from "../../lib/constants/business";
import {
  MARKETPLACE_PRICE_UPDATES_CACHE_MAX_ENTRIES,
  MARKETPLACE_PRICE_UPDATES_CACHE_TTL_MS,
} from "../../lib/constants/marketplace-price-updates";
import { isFeatureEnabled, resolvedFeatureFlags } from "../../lib/feature-flags";
import { MARKETPLACE_PRICE_UPDATERS } from "../../lib/marketplace-price-updaters";
import { recordMarketplaceActivity } from "../../lib/marketplace-sync/org-marketplaces";
import { loadMarketplacePriceUpdates } from "../../lib/marketplace-price-updates";
import { createOrgReadCache } from "../../lib/org-read-cache";
import {
  isPlatformStaff,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery } from "./shared";

const marketplacePriceUpdatesCache = createOrgReadCache<MarketplacePriceUpdates>(
  "org.marketplacePriceUpdates",
  MARKETPLACE_PRICE_UPDATES_CACHE_TTL_MS,
  MARKETPLACE_PRICE_UPDATES_CACHE_MAX_ENTRIES,
);

async function enabledMarketplaces(c: Context<AppEnv>): Promise<MarketplaceKey[] | null> {
  const orgId = c.get("orgId");
  const isStaff = await isPlatformStaff(c.get("userId"));
  const isEnabled =
    isFeatureEnabled("marketplaceListings", { orgId, isStaff }) &&
    isFeatureEnabled("marketplacePriceUpdates", { orgId, isStaff });
  if (!isEnabled) return null;
  return releasedMarketplaces(resolvedFeatureFlags({ orgId, isStaff })).map((marketplace) => marketplace.key);
}

export const marketplacePriceUpdatesRoute = new Hono<AppEnv>()
  .get("/marketplace-price-updates", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const marketplaces = await enabledMarketplaces(c);
    return businessQuery(c, async (tx, access) => {
      if (access.isLocked || !marketplaces) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
      const data = await marketplacePriceUpdatesCache.get(orgId, JSON.stringify(marketplaces), () =>
        loadMarketplacePriceUpdates(tx, orgId, marketplaces),
      );
      return { success: true, data };
    });
  })
  .post(
    "/marketplace-price-updates",
    requireAuth,
    rejectAccountChangesWhileImpersonating,
    requireOrg,
    async (c) => {
      const marketplaces = await enabledMarketplaces(c);
      const access = await authQuery(c.get("jwtClaims"), (tx) =>
        loadBusinessAccess(tx, c.get("orgId"), c.get("orgRole")),
      );
      if (access.isLocked || !marketplaces) return c.json(BUSINESS_UPGRADE_REQUIRED_RESULT);
      if (!access.canManageSettings) return c.json(BUSINESS_FORBIDDEN_RESULT);
      const outcomes = [];
      for (const marketplace of marketplaces) {
        const outcome = await MARKETPLACE_PRICE_UPDATERS[marketplace]?.(c.get("orgId"));
        if (!outcome) continue;
        outcomes.push(outcome);
        await authQuery(c.get("jwtClaims"), (tx) =>
          recordMarketplaceActivity(tx, c.get("orgId"), marketplace, "priceUpdates", outcome.errorCode),
        );
      }
      const data: MarketplacePriceUpdateResult = { outcomes };
      return c.json({ success: true, data });
    },
  );
