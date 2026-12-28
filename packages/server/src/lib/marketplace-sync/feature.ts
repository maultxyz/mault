import { isMarketplaceReleased, marketplaceByKey, type MarketplaceKey } from "@magic-vault/shared";
import type { Context } from "hono";
import { isPlatformStaff, type AppEnv } from "../../middleware/auth";
import { isFeatureEnabled, resolvedFeatureFlags } from "../feature-flags";

export async function isMarketplaceSyncEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("marketplaceSync", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export async function syncedSalesMarketplace(c: Context<AppEnv>, salesChannel: string): Promise<MarketplaceKey | null> {
  const marketplace = marketplaceByKey(salesChannel);
  if (!marketplace || !(await isMarketplaceSyncEnabled(c))) return null;
  const featureFlags = resolvedFeatureFlags({
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
  return isMarketplaceReleased(marketplace, featureFlags) ? marketplace.key : null;
}
