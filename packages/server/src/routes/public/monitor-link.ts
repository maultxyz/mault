import { EMPTY_CARD_FILTERS, type MonitorLinkInfo } from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { publicReadQuery } from "../../db";
import { verifyMonitorLink } from "../../lib/monitor-links";
import { acceptsCardmarketConditions, cardsSummaryForConditionScaleAudience } from "../../lib/condition-scale";
import { loadProfileLinkInfo } from "../../lib/org-profiles";
import { findLiveShareLinkShortUrl } from "../../lib/share-links";
import { loadOrgPricing } from "../../lib/price-source";
import { shareLinkRateLimit } from "../../lib/share-link-rate-limit";
import type { MonitorLinkClaims } from "../../lib/interfaces/monitor-links";
import type { AppEnv } from "../../middleware/auth";
import { MONITOR_LINK_INVALID_MESSAGE } from "../../lib/constants/auth";
import { createPublicTradeOffersRoute } from "./trade-offers";
import { createPublicCardBrowseRoute } from "./card-browse";
import { readCardsSummary } from "../collections/cards-read";
import { parseCardsQuery } from "../collections/cards-query";
import {
  pricesForShareLink,
  scansForShareLink,
  statsForShareLink,
} from "../../lib/share-link-pricing";
import { collectionShareLinkScope } from "../../lib/share-link-scopes";

async function claimsFor(c: Context<AppEnv>): Promise<MonitorLinkClaims | null> {
  const token = c.req.query("token");
  return token ? verifyMonitorLink(token) : null;
}

export const publicMonitorLinkRoute = new Hono<AppEnv>()
  .use("/monitor-link", shareLinkRateLimit)
  .use("/monitor-link/*", shareLinkRateLimit)
  .route(
    "/monitor-link",
    createPublicTradeOffersRoute(async (c) => {
      const claims = await claimsFor(c);
      return claims
        ? {
            allowsTradeOffers: claims.purpose === "trade",
            showsPrices: claims.showsPrices,
            requiresGuestContact: claims.requiresGuestContact,
            requiresGuestAccount: claims.requiresGuestAccount,
            scope: {
              kind: "collection",
              orgId: claims.orgId,
              collectionId: claims.collectionId,
            },
          }
        : null;
    }),
  )
  .route(
    "/monitor-link/browse",
    createPublicCardBrowseRoute({
      readsCache: null,
      resolveScope: async (c) => {
        const claims = await claimsFor(c);
        return claims ? collectionShareLinkScope(claims) : null;
      },
      infoExtras: async (_c, orgId) => ({ ...(await loadProfileLinkInfo(orgId)) }),
    }),
  )
  .get("/monitor-link", async (c) => {
    const claims = await claimsFor(c);
    if (!claims) {
      return c.json({ success: false, message: MONITOR_LINK_INVALID_MESSAGE }, 401);
    }
    const [pricing, shortUrl] = await Promise.all([
      publicReadQuery((tx) => loadOrgPricing(tx, claims.orgId)),
      claims.linkGuid ? findLiveShareLinkShortUrl(claims.orgId, claims.linkGuid) : null,
    ]);
    return c.json({
      success: true,
      message: "Valid monitor link.",
      data: {
        collectionGuid: claims.collectionGuid,
        collectionName: claims.collectionName,
        expiresAt: claims.expiresAt.toISOString(),
        priceSource: pricing.source,
        conditionMultipliers: pricing.conditionMultipliers,
        showsPrices: claims.showsPrices,
        showsScans: claims.showsScans,
        ...(claims.showsStats ? {} : { showsStats: false }),
        requiresGuestContact: claims.requiresGuestContact,
        requiresGuestAccount: claims.requiresGuestAccount,
        purpose: claims.purpose,
        ...(shortUrl ? { shortUrl } : {}),
      } satisfies MonitorLinkInfo,
    });
  })
  .get("/monitor-link/cards/summary", async (c) => {
    const claims = await claimsFor(c);
    if (!claims) {
      return c.json({ success: false, message: MONITOR_LINK_INVALID_MESSAGE }, 401);
    }
    const requested = parseCardsQuery(c.req.query());
    const publicQueryParams = {
      search: requested.search,
      filters: JSON.stringify({
        ...EMPTY_CARD_FILTERS,
        sets: requested.filters.sets,
        rarities: requested.filters.rarities,
        colors: requested.filters.colors,
        foilTypes: requested.filters.foilTypes,
      }),
    };
    const data = await readCardsSummary(
      publicReadQuery,
      claims.collectionGuid,
      claims.orgId,
      publicQueryParams,
    );
    if (!data) {
      return c.json({ success: false, message: "Collection not found." });
    }
    return c.json({
      success: true,
      data: scansForShareLink(
        pricesForShareLink(
          statsForShareLink(
            cardsSummaryForConditionScaleAudience(
              data,
              acceptsCardmarketConditions({ orgId: claims.orgId, isStaff: false }),
            ),
            claims.showsStats,
          ),
          claims.showsPrices,
        ),
        claims.showsScans,
      ),
    });
  });
