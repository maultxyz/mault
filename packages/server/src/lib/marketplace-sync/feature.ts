import type { Context } from "hono";
import { isPlatformStaff, type AppEnv } from "../../middleware/auth";
import { isFeatureEnabled } from "../feature-flags";

export async function isMarketplaceSyncEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("marketplaceSync", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}
