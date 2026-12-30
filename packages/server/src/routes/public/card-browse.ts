import {
  SCAN_IMAGE_SIDE_QUERY_PARAM,
  parseScanImageSide,
  toConditionScale,
  type PublicCardBrowseInfo,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { eq } from "drizzle-orm";
import { publicReadQuery } from "../../db";
import { orgSettings } from "../../db/schema";
import { brandedScanImageResponse } from "../../lib/branded-scan-image";
import { MONITOR_LINK_INVALID_MESSAGE } from "../../lib/constants/auth";
import { EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL } from "../../lib/constants/http-caching";
import { isOutsideRequestStorefront } from "../../lib/org-domains";
import { PUBLIC_CARD_NOT_FOUND_MESSAGE } from "../../lib/constants/public-cards";
import type { PublicCardBrowseRouteOptions } from "../../lib/interfaces/public-cards";
import { loadOrgPricing } from "../../lib/price-source";
import {
  loadNarrowedPublicCardFacets,
  loadPublicCardDetail,
  loadPublicCardFacets,
  loadPublicCardGames,
  loadPublicCardPage,
  loadPublicCardScanImage,
  narrowsPublicCardFacets,
  parsePublicCardsRequest,
  publicCardFacetsCache,
  publicCardFacetsCacheKey,
  publicCardReadsKey,
} from "../../lib/public-card-browse";
import { createSharedLoads } from "../../lib/shared-loads";
import { loadStoredShopLogos, resolveShopLogos } from "../../lib/shop-logos";
import { loadShopPhotoRow, resolveShopPhotoUrl } from "../../lib/shop-photo";
import type { AppEnv } from "../../middleware/auth";
import { isUuid } from "../collections/cards-query";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { acceptsCardmarketConditions } from "../../lib/condition-scale";
import { orgHasFeature } from "../../lib/plan-config";
import { watermarksScanImageDownloads } from "../../lib/scan-image-watermark";

const showsShopLogos = (orgId: string) =>
  isFeatureEnabled("shopLogos", { orgId, isStaff: false });
const helpsFindCards = (orgId: string) =>
  isFeatureEnabled("publicCardFinding", { orgId, isStaff: false });

export function createPublicCardBrowseRoute({
  resolveScope,
  infoExtras,
  readsCache,
  isEdgeCacheable,
}: PublicCardBrowseRouteOptions) {
  const loadOnce = createSharedLoads<unknown>();
  const cached = async (
    key: string | null,
    load: () => Promise<unknown>,
  ): Promise<unknown> => {
    const hit = key && readsCache ? readsCache.get(key) : undefined;
    if (hit !== undefined) return hit;
    if (!key) return load();
    return loadOnce(key, async () => {
      const data = await load();
      if (readsCache && data !== null) readsCache.set(key, data);
      return data;
    });
  };
  const resolveStorefrontScope = async (c: Context<AppEnv>) => {
    const scope = await resolveScope(c);
    return scope && !(await isOutsideRequestStorefront(c, scope.orgId)) ? scope : null;
  };
  const invalidLink = (c: Context<AppEnv>) =>
    c.json({ success: false, message: MONITOR_LINK_INVALID_MESSAGE }, 401);

  return new Hono<AppEnv>()
    .use("*", async (c, next) => {
      await next();
      if (c.res.ok && !c.res.headers.has("Cache-Control") && isEdgeCacheable?.(c)) {
        c.res.headers.set("Cache-Control", EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL);
      }
    })
    .get("/", async (c) => {
      const scope = await resolveStorefrontScope(c);
      if (!scope) return invalidLink(c);
      const extras = infoExtras ? await infoExtras(c, scope.orgId) : {};
      const data = await cached(publicCardReadsKey(scope, "info", {}), () =>
        publicReadQuery(async (tx) => {
          const pricing = await loadOrgPricing(tx, scope.orgId);
          const { cardCount, games } = await loadPublicCardGames(tx, scope);
          const hasBusinessTools = await orgHasFeature(tx, scope.orgId, "businessTools");
          const shopPhotoUrl = hasBusinessTools
            ? await resolveShopPhotoUrl(await loadShopPhotoRow(tx, scope.orgId))
            : null;
          const [settings] = await tx
            .select({ primaryColor: orgSettings.primaryColor, conditionScale: orgSettings.conditionScale })
            .from(orgSettings)
            .where(eq(orgSettings.orgId, scope.orgId))
            .limit(1);
          const info: PublicCardBrowseInfo = {
            cardCount,
            showsPrices: scope.showsPrices,
            showsScans: scope.showsScans,
            priceSource: pricing.source,
            conditionMultipliers: pricing.conditionMultipliers,
            games,
            shopPhotoUrl,
            ...(hasBusinessTools && showsShopLogos(scope.orgId)
              ? { shopLogos: await resolveShopLogos(await loadStoredShopLogos(tx, scope.orgId)) }
              : {}),
            primaryColor: settings?.primaryColor ?? null,
            ...(acceptsCardmarketConditions({ orgId: scope.orgId, isStaff: false }) && {
              conditionScale: toConditionScale(settings?.conditionScale),
            }),
          };
          return info;
        }),
      );
      return c.json({
        success: true,
        data: {
          ...extras,
          ...(data as object),
          ...(helpsFindCards(scope.orgId) ? { helpsFindCards: true } : {}),
        },
      });
    })
    .get("/facets", async (c) => {
      const scope = await resolveStorefrontScope(c);
      if (!scope) return invalidLink(c);
      const gameKey = c.req.query("game") || null;
      const request = parsePublicCardsRequest(
        c.req.query(),
        scope.showsPrices,
        acceptsCardmarketConditions({ orgId: scope.orgId, isStaff: false }),
      );
      const narrowsFacets = helpsFindCards(scope.orgId) && narrowsPublicCardFacets(request);
      const load = () =>
        publicReadQuery(async (tx) => {
          const pricing = await loadOrgPricing(tx, scope.orgId);
          return narrowsFacets
            ? loadNarrowedPublicCardFacets(tx, scope, request, pricing)
            : loadPublicCardFacets(tx, scope, gameKey, pricing, request.conditionScale);
        });
      const facetsKey = publicCardFacetsCacheKey(scope, c.req.query());
      if (!facetsKey) {
        return c.json({ success: true, data: await cached(publicCardReadsKey(scope, "facets", c.req.query()), load) });
      }
      const hit = publicCardFacetsCache.get(facetsKey);
      if (hit !== undefined) return c.json({ success: true, data: hit });
      const data = await loadOnce(`facets:${facetsKey}`, async () => {
        const facets = await load();
        publicCardFacetsCache.set(facetsKey, facets);
        return facets;
      });
      return c.json({ success: true, data });
    })
    .get("/cards/:scanId", async (c) => {
      const scope = await resolveStorefrontScope(c);
      if (!scope) return invalidLink(c);
      const scanId = c.req.param("scanId");
      const notFound = () =>
        c.json({ success: false, message: PUBLIC_CARD_NOT_FOUND_MESSAGE }, 404);
      if (!isUuid(scanId)) return notFound();
      const data = await cached(publicCardReadsKey(scope, `card:${scanId}`, {}), () =>
        publicReadQuery((tx) => loadPublicCardDetail(tx, scope, scanId)),
      );
      if (!data) return notFound();
      return c.json({ success: true, data });
    })
    .get("/cards/:scanId/scan-image/download", async (c) => {
      const scope = await resolveStorefrontScope(c);
      if (!scope) return invalidLink(c);
      const scanId = c.req.param("scanId");
      if (!isUuid(scanId)) return brandedScanImageResponse(c, null);
      const side = parseScanImageSide(c.req.query(SCAN_IMAGE_SIDE_QUERY_PARAM));
      const image = await loadPublicCardScanImage(scope, scanId, side);
      return brandedScanImageResponse(
        c,
        image,
        image ? await publicReadQuery((tx) => watermarksScanImageDownloads(tx, scope.orgId, false)) : true,
      );
    })
    .get("/cards", async (c) => {
      const scope = await resolveStorefrontScope(c);
      if (!scope) return invalidLink(c);
      const request = parsePublicCardsRequest(
        c.req.query(),
        scope.showsPrices,
        acceptsCardmarketConditions({ orgId: scope.orgId, isStaff: false }),
      );
      const data = await cached(publicCardReadsKey(scope, "cards", c.req.query()), () =>
        publicReadQuery(async (tx) =>
          loadPublicCardPage(tx, scope, request, await loadOrgPricing(tx, scope.orgId)),
        ),
      );
      return c.json({ success: true, data });
    });
}
