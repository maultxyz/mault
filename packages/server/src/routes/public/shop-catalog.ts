import { SHOP_CATALOG_GUID_PARAM } from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { createMiddleware } from "hono/factory";
import { loadProfileLinkInfo } from "../../lib/org-profiles";
import type { ShopCatalogClaims } from "../../lib/interfaces/share-tokens";
import { rejectWhenShareLinkRateLimited } from "../../lib/share-link-rate-limit";
import { shopCatalogScope, shopCatalogTradeOfferLink } from "../../lib/share-link-scopes";
import {
  isCatalogTradeOffersEnabled,
  shopCatalogReadsCache,
  verifyPublicShopCatalog,
  verifyShopCatalogLink,
} from "../../lib/shop-catalogs";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { MONITOR_LINK_INVALID_MESSAGE } from "../../lib/constants/auth";
import {
  loadPublicLookingForCards,
  loadPublicLookingForOverview,
  loadPublicLookingForPage,
} from "../../lib/looking-for-list";
import { readLookingForCardsRequest } from "../../lib/looking-for-list-request";
import { PUBLIC_SHOP_CATALOG_CACHE_PREFIX } from "../../lib/constants/shop-catalogs";
import type { AppEnv } from "../../middleware/auth";
import { createPublicCardBrowseRoute } from "./card-browse";
import { createPublicCardReservationsRoute } from "./card-reservations";
import { createPublicTradeOffersRoute } from "./trade-offers";

function claimsFor(c: Context<AppEnv>): Promise<ShopCatalogClaims | null> {
  const token = c.req.query("token");
  if (token) return verifyShopCatalogLink(token);
  const catalogGuid = c.req.query(SHOP_CATALOG_GUID_PARAM);
  return catalogGuid ? verifyPublicShopCatalog(catalogGuid) : Promise.resolve(null);
}

const shopCatalogRateLimit = createMiddleware<AppEnv>(async (c, next) => {
  const token = c.req.query("token");
  const catalogGuid = c.req.query(SHOP_CATALOG_GUID_PARAM);
  const limitKey = token ?? (catalogGuid ? `${PUBLIC_SHOP_CATALOG_CACHE_PREFIX}${catalogGuid}` : null);
  if (limitKey) {
    const rejection = rejectWhenShareLinkRateLimited(c, limitKey);
    if (rejection) return rejection;
  }
  await next();
});

const shopCatalogBrowseRoute = createPublicCardBrowseRoute({
  readsCache: shopCatalogReadsCache,
  isEdgeCacheable: (c) => !c.req.query("token"),
  resolveScope: async (c) => {
    const claims = await claimsFor(c);
    return claims ? shopCatalogScope(claims) : null;
  },
  infoExtras: async (c) => {
    const claims = await claimsFor(c);
    if (!claims) return {};
    return {
      catalogGuid: claims.catalogGuid,
      name: claims.name,
      allowsReservations: claims.allowsReservations,
      reservationsRequireAccount: claims.reservationsRequireAccount && !claims.isKiosk,
      ...(isCatalogTradeOffersEnabled(claims.orgId)
        ? { acceptsTradeOffers: claims.acceptsTradeOffers }
        : {}),
      ...(claims.isKiosk ? { isKiosk: true } : {}),
      reservationHoldDays: claims.reservationHoldDays,
      ...(claims.reservationPolicy &&
      isFeatureEnabled("catalogReservationPolicy", { orgId: claims.orgId, isStaff: false })
        ? { reservationPolicy: claims.reservationPolicy }
        : {}),
      ...(claims.isKiosk ? {} : await loadProfileLinkInfo(claims.orgId)),
    };
  },
});

export const publicShopCatalogRoute = new Hono<AppEnv>()
  .use("/shop-catalog", shopCatalogRateLimit)
  .use("/shop-catalog/*", shopCatalogRateLimit)
  .get("/shop-catalog/looking-for", async (c) => {
    const claims = await claimsFor(c);
    if (!claims) return c.json({ success: false, message: MONITOR_LINK_INVALID_MESSAGE }, 401);
    return c.json({ success: true, data: await loadPublicLookingForCards(claims.orgId) });
  })
  .get("/shop-catalog/looking-for/overview", async (c) => {
    const claims = await claimsFor(c);
    if (!claims) return c.json({ success: false, message: MONITOR_LINK_INVALID_MESSAGE }, 401);
    return c.json({ success: true, data: await loadPublicLookingForOverview(claims.orgId) });
  })
  .get("/shop-catalog/looking-for/cards", async (c) => {
    const claims = await claimsFor(c);
    if (!claims) return c.json({ success: false, message: MONITOR_LINK_INVALID_MESSAGE }, 401);
    return c.json({
      success: true,
      data: await loadPublicLookingForPage(claims.orgId, readLookingForCardsRequest(c)),
    });
  })
  .route("/shop-catalog", createPublicCardReservationsRoute(claimsFor))
  .route(
    "/shop-catalog",
    createPublicTradeOffersRoute(async (c) => {
      const claims = await claimsFor(c);
      return claims
        ? shopCatalogTradeOfferLink(claims, isCatalogTradeOffersEnabled(claims.orgId))
        : null;
    }),
  )
  .route("/shop-catalog", shopCatalogBrowseRoute);
