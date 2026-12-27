import {
  MARKETPLACE_STOCK_REMOVAL_IDS_MAX,
  MARKETPLACE_STOCK_REMOVALS_MAX_ROWS,
  type MarketplaceSettingsInput,
  type MarketplaceSettingsResult,
  type MarketplaceStatusList,
  type MarketplaceStockRemovalList,
  type MarketplaceStockRemovedInput,
  type MarketplaceStockRemovedResult,
  type MarketplaceStockSyncResult,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { BUSINESS_FORBIDDEN_RESULT, BUSINESS_UPGRADE_REQUIRED_RESULT } from "../../lib/constants/business";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { recordMarketplaceActivity, setMarketplaceStockSync } from "../../lib/marketplace-sync/org-marketplaces";
import {
  loadMarketplaceLinks,
  loadMarketplaceStatuses,
  marketplacesForSync,
  syncedMarketplaceKey,
} from "../../lib/marketplace-sync/status";
import {
  countStockRemovalsByMarketplace,
  deleteStockRemovals,
  groupStockRemovals,
  loadStockRemovalCopies,
} from "../../lib/marketplace-sync/stock-removals";
import { syncMarketplaceStock } from "../../lib/marketplace-sync/stock-sync";
import { authQuery } from "../../db";
import { loadBusinessAccess } from "../../lib/business-access";
import {
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery, readJson } from "./shared";

export const marketplacesRoute = new Hono<AppEnv>()
  .get("/marketplaces", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const marketplaces = await marketplacesForSync(c);
    const links = marketplaces ? await loadMarketplaceLinks(orgId, marketplaces) : new Map();
    return businessQuery(c, async (tx, access) => {
      if (access.isLocked || !marketplaces) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageListings && !access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const data: MarketplaceStatusList = {
        canManage: access.canManageSettings,
        marketplaces: await loadMarketplaceStatuses(tx, orgId, marketplaces, links),
      };
      return { success: true, data };
    });
  })
  .put("/marketplaces/:key", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const body = await readJson<MarketplaceSettingsInput>(c);
    const marketplaces = await marketplacesForSync(c);
    const links = marketplaces ? await loadMarketplaceLinks(orgId, marketplaces) : new Map();
    return businessQuery(c, async (tx, access) => {
      if (access.isLocked || !marketplaces) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      const marketplace = syncedMarketplaceKey(marketplaces, c.req.param("key"));
      const errorCode = !access.canManageSettings ? "notAllowed" : !marketplace ? "unknownMarketplace" : null;
      if (marketplace && !errorCode && typeof body.syncsStock === "boolean") {
        await setMarketplaceStockSync(tx, orgId, marketplace, body.syncsStock);
      }
      const data: MarketplaceSettingsResult = {
        errorCode,
        status: {
          canManage: access.canManageSettings,
          marketplaces: await loadMarketplaceStatuses(tx, orgId, marketplaces, links),
        },
      };
      return { success: true, data };
    });
  })
  .get("/marketplaces/:key/stock-removals", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const marketplaces = await marketplacesForSync(c);
    return businessQuery(c, async (tx, access) => {
      if (access.isLocked || !marketplaces) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageListings && !access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const marketplace = syncedMarketplaceKey(marketplaces, c.req.param("key"));
      if (!marketplace) return BUSINESS_FORBIDDEN_RESULT;
      const copies = await loadStockRemovalCopies(tx, orgId, marketplace, MARKETPLACE_STOCK_REMOVALS_MAX_ROWS);
      const counts = await countStockRemovalsByMarketplace(tx, orgId);
      const data: MarketplaceStockRemovalList = {
        removals: groupStockRemovals(marketplace, copies),
        totalCount: counts.get(marketplace) ?? 0,
      };
      return { success: true, data };
    });
  })
  .post("/marketplaces/:key/stock-removals/removed", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const body = await readJson<MarketplaceStockRemovedInput>(c);
    const removalIds = (Array.isArray(body.removalIds) ? body.removalIds : [])
      .filter((id): id is string => typeof id === "string" && UUID_PATTERN.test(id))
      .slice(0, MARKETPLACE_STOCK_REMOVAL_IDS_MAX);
    const marketplaces = await marketplacesForSync(c);
    return businessQuery(c, async (tx, access) => {
      if (access.isLocked || !marketplaces) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageListings && !access.canFulfilOrders) return BUSINESS_FORBIDDEN_RESULT;
      const marketplace = syncedMarketplaceKey(marketplaces, c.req.param("key"));
      if (!marketplace) return BUSINESS_FORBIDDEN_RESULT;
      const removedCount = await deleteStockRemovals(tx, orgId, marketplace, removalIds);
      if (removedCount > 0) await recordMarketplaceActivity(tx, orgId, marketplace, "stockSync", null);
      const data: MarketplaceStockRemovedResult = { removedCount };
      return { success: true, data };
    });
  })
  .post("/marketplaces/:key/stock-sync", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const marketplaces = await marketplacesForSync(c);
    const access = await authQuery(c.get("jwtClaims"), (tx) => loadBusinessAccess(tx, orgId, c.get("orgRole"), c.get("userId")));
    if (access.isLocked || !marketplaces) return c.json(BUSINESS_UPGRADE_REQUIRED_RESULT);
    if (!access.canManageListings) return c.json(BUSINESS_FORBIDDEN_RESULT);
    const marketplace = syncedMarketplaceKey(marketplaces, c.req.param("key"));
    if (!marketplace) return c.json(BUSINESS_FORBIDDEN_RESULT);
    const results = await syncMarketplaceStock(orgId);
    const data: MarketplaceStockSyncResult = results[marketplace] ?? { removedCount: 0, errorCode: null };
    return c.json({ success: true, data });
  });
