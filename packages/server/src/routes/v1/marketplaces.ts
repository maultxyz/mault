import {
  apiMarketplaceStockRemovalsQuerySchema,
  apiMarketplaceStockRemovedBodySchema,
  MARKETPLACE_STOCK_REMOVALS_MAX_ROWS,
  type MarketplaceStockRemoval,
} from "@magic-vault/shared";
import type { Handler } from "hono";
import { apiKeyQuery, db } from "../../db";
import { PUBLIC_API_MARKETPLACE_SYNC_REQUIRED } from "../../lib/constants/api-keys";
import type { ApiKeyEnv } from "../../lib/interfaces/api-keys";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { recordMarketplaceActivity } from "../../lib/marketplace-sync/org-marketplaces";
import {
  deleteStockRemovals,
  groupStockRemovals,
  loadStockRemovalCopies,
} from "../../lib/marketplace-sync/stock-removals";
import { orgHasFeature } from "../../lib/plan-config";
import { parsePublicApiInput } from "../../lib/public-api/pagination";
import { apiError, toCompleteApiList } from "../../lib/public-api/responses";

async function canSyncMarketplaceStock(orgId: string): Promise<boolean> {
  const audience = { orgId, isStaff: false };
  if (!isFeatureEnabled("marketplaceListings", audience) || !isFeatureEnabled("marketplaceSync", audience)) return false;
  return db.transaction((tx) => orgHasFeature(tx, orgId, "businessTools"));
}

function toApiStockRemoval(removal: MarketplaceStockRemoval) {
  return {
    object: "marketplace_stock_removal" as const,
    removal_ids: removal.removalIds,
    marketplace: removal.marketplace,
    name: removal.name,
    set_name: removal.setName,
    collector_number: removal.collectorNumber,
    condition: removal.condition,
    is_foil: removal.isFoil,
    language: removal.language,
    quantity: removal.quantity,
    reason: removal.reason,
    tcgplayer_product_id: removal.tcgplayerProductId,
    seller_listing_url: removal.sellerListingUrl,
    queued_at: removal.queuedAt,
  };
}

export const listMarketplaceStockRemovalsHandler: Handler<ApiKeyEnv> = async (c) => {
  const orgId = c.get("orgId");
  const query = parsePublicApiInput(apiMarketplaceStockRemovalsQuerySchema, c.req.query());
  if (!(await canSyncMarketplaceStock(orgId))) {
    return apiError(c, 403, "forbidden", PUBLIC_API_MARKETPLACE_SYNC_REQUIRED);
  }
  const removals = await apiKeyQuery(orgId, async (tx) =>
    groupStockRemovals(
      query.marketplace,
      await loadStockRemovalCopies(tx, orgId, query.marketplace, MARKETPLACE_STOCK_REMOVALS_MAX_ROWS),
    ),
  );
  return c.json(toCompleteApiList(removals.map(toApiStockRemoval)));
};

export const markMarketplaceStockRemovedHandler: Handler<ApiKeyEnv> = async (c) => {
  const orgId = c.get("orgId");
  const body = parsePublicApiInput(apiMarketplaceStockRemovedBodySchema, await c.req.json().catch(() => null));
  if (!(await canSyncMarketplaceStock(orgId))) {
    return apiError(c, 403, "forbidden", PUBLIC_API_MARKETPLACE_SYNC_REQUIRED);
  }
  const removed = await apiKeyQuery(orgId, async (tx) => {
    const count = await deleteStockRemovals(tx, orgId, body.marketplace, body.removal_ids);
    if (count > 0) await recordMarketplaceActivity(tx, orgId, body.marketplace, "stockSync", null);
    return count;
  });
  return c.json({ object: "marketplace_stock_removed" as const, removed });
};
