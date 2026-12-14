import type { MiddlewareHandler } from "hono";
import { scheduleMarketplaceStockSync } from "../lib/marketplace-sync/stock-sync";
import type { AppEnv } from "./auth";

export const syncMarketplaceStockAfterWrites: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next();
  if (c.req.method === "GET" || c.req.method === "HEAD") return;
  const orgId = c.get("orgId");
  if (orgId) scheduleMarketplaceStockSync(orgId);
};
