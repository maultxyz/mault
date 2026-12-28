import {
  marketplacePriceFileRequestSchema,
  marketplacePriceFileSentSchema,
  releasedMarketplaces,
  type MarketplaceKey,
  type MarketplacePriceFileSent,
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
import { isBusinessWorkflowEnabled } from "../../lib/business-workflow-flag";
import { FULL_CARD_LIST_QUEUE_FULL_MESSAGE } from "../../lib/constants/org-request-queues";
import { isFeatureEnabled, resolvedFeatureFlags } from "../../lib/feature-flags";
import { MARKETPLACE_PRICE_UPDATERS } from "../../lib/marketplace-price-updaters";
import { recordMarketplaceActivity } from "../../lib/marketplace-sync/org-marketplaces";
import { recordMarketplaceSentPrices } from "../../lib/marketplace-listings";
import { buildMarketplacePriceFile, loadMarketplacePriceFileCopies } from "../../lib/marketplace-price-file";
import { loadMarketplacePriceUpdates } from "../../lib/marketplace-price-updates";
import { cardExportQueue } from "../../lib/org-request-queue";
import { createOrgReadCache } from "../../lib/org-read-cache";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery, readJson } from "./shared";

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
      if (!access.canManageListings) return BUSINESS_FORBIDDEN_RESULT;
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
        loadBusinessAccess(tx, c.get("orgId"), c.get("orgRole"), c.get("userId")),
      );
      if (access.isLocked || !marketplaces) return c.json(BUSINESS_UPGRADE_REQUIRED_RESULT);
      if (!access.canManageListings) return c.json(BUSINESS_FORBIDDEN_RESULT);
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
  )
  .post("/marketplace-price-updates/file", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const orgId = c.get("orgId");
    const input = marketplacePriceFileRequestSchema.safeParse(await readJson(c));
    if (!input.success) return c.json({ success: false, message: "Invalid marketplace." }, 400);
    const { marketplace } = input.data;
    const isAvailable =
      (await isBusinessWorkflowEnabled(c)) && (await enabledMarketplaces(c))?.includes(marketplace) === true;
    const queuedFile = cardExportQueue.tryRun(orgId, async () => {
      const loaded = await authQuery(c.get("jwtClaims"), async (tx) => {
        const access = await loadBusinessAccess(tx, orgId, c.get("orgRole"), c.get("userId"));
        if (access.isLocked || !isAvailable) return BUSINESS_UPGRADE_REQUIRED_RESULT;
        if (!access.canManageListings) return BUSINESS_FORBIDDEN_RESULT;
        return { success: true as const, ...(await loadMarketplacePriceFileCopies(tx, orgId, marketplace)) };
      });
      if (!("copies" in loaded)) return loaded;
      return { success: true, data: await buildMarketplacePriceFile(marketplace, loaded.copies, loaded.pricing) };
    });
    if (!queuedFile) return c.json({ success: false, message: FULL_CARD_LIST_QUEUE_FULL_MESSAGE }, 429);
    return c.json(await queuedFile);
  })
  .post(
    "/marketplace-price-updates/file/sent",
    requireAuth,
    rejectAccountChangesWhileImpersonating,
    requireOrg,
    async (c) => {
      const orgId = c.get("orgId");
      const input = marketplacePriceFileSentSchema.safeParse(await readJson(c));
      if (!input.success) return c.json({ success: false, message: "Invalid prices." }, 400);
      const { marketplace, sentPrices } = input.data;
      const isAvailable =
        (await isBusinessWorkflowEnabled(c)) && (await enabledMarketplaces(c))?.includes(marketplace) === true;
      return businessQuery(c, async (tx, access) => {
        if (access.isLocked || !isAvailable) return BUSINESS_UPGRADE_REQUIRED_RESULT;
        if (!access.canManageListings) return BUSINESS_FORBIDDEN_RESULT;
        const { updated } = await recordMarketplaceSentPrices(
          tx,
          orgId,
          marketplace,
          sentPrices.map(({ scanIds, price }) => ({ cardIds: scanIds, price })),
        );
        await recordMarketplaceActivity(tx, orgId, marketplace, "priceUpdates", null);
        const data: MarketplacePriceFileSent = { updatedCopyCount: updated };
        return { success: true, data };
      });
    },
  );
