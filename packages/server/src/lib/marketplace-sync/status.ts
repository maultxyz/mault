import {
  marketplaceByKey,
  releasedMarketplaces,
  type MarketplaceActivities,
  type MarketplaceKey,
  type MarketplaceStatus,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { eq } from "drizzle-orm";
import type { Transaction } from "../../db";
import { orgMarketplaces } from "../../db/schema";
import { isPlatformStaff, type AppEnv } from "../../middleware/auth";
import { isFeatureEnabled, resolvedFeatureFlags } from "../feature-flags";
import { MARKETPLACE_LINK_CHECKS } from "./marketplace-links";
import { countStockRemovalsByMarketplace } from "./stock-removals";

export async function marketplacesForSync(c: Context<AppEnv>): Promise<MarketplaceKey[] | null> {
  const orgId = c.get("orgId");
  const isStaff = await isPlatformStaff(c.get("userId"));
  const isEnabled =
    isFeatureEnabled("marketplaceListings", { orgId, isStaff }) &&
    isFeatureEnabled("marketplaceSync", { orgId, isStaff });
  if (!isEnabled) return null;
  return releasedMarketplaces(resolvedFeatureFlags({ orgId, isStaff })).map((marketplace) => marketplace.key);
}

export function syncedMarketplaceKey(marketplaces: MarketplaceKey[], value: string): MarketplaceKey | null {
  const key = marketplaceByKey(value)?.key ?? null;
  return key && marketplaces.includes(key) ? key : null;
}

export async function loadMarketplaceLinks(
  orgId: string,
  marketplaces: MarketplaceKey[],
): Promise<Map<MarketplaceKey, boolean | null>> {
  const links = new Map<MarketplaceKey, boolean | null>();
  for (const marketplace of marketplaces) {
    const checkLink = MARKETPLACE_LINK_CHECKS[marketplace];
    links.set(marketplace, checkLink ? await checkLink(orgId) : null);
  }
  return links;
}

export async function loadMarketplaceStatuses(
  tx: Transaction,
  orgId: string,
  marketplaces: MarketplaceKey[],
  links: Map<MarketplaceKey, boolean | null>,
): Promise<MarketplaceStatus[]> {
  const rows = await tx
    .select({
      marketplace: orgMarketplaces.marketplace,
      stockSyncEnabledAt: orgMarketplaces.stockSyncEnabledAt,
      activities: orgMarketplaces.activities,
    })
    .from(orgMarketplaces)
    .where(eq(orgMarketplaces.orgId, orgId));
  const counts = await countStockRemovalsByMarketplace(tx, orgId);
  return marketplaces.map((marketplace) => {
    const row = rows.find((candidate) => candidate.marketplace === marketplace);
    const syncsStock = !!row?.stockSyncEnabledAt;
    return {
      marketplace,
      isLinked: links.get(marketplace) ?? null,
      syncsStock,
      pendingStockRemovalCount: syncsStock ? (counts.get(marketplace) ?? 0) : 0,
      activities: (row?.activities ?? {}) as MarketplaceActivities,
    };
  });
}
