import { Hono } from "hono";
import { recordPublicRouteUsage } from "../../lib/api-usage";
import { UNCACHED_PUBLIC_ROUTE_CACHE_CONTROL } from "../../lib/constants/http-caching";
import { usageEndpointOf } from "../../lib/public-api/usage-endpoint";
import type { AppEnv } from "../../middleware/auth";
import { publicCardShareLinkRoute } from "./card-share-link";
import { firmwareReleasesRoute } from "./firmware-releases";
import { publicGamesRoute } from "./games";
import { healthRoute } from "./health";
import { publicMetricsRoute } from "./metrics";
import { publicMonitorLinkRoute } from "./monitor-link";
import { publicPiLinkRoute } from "./pi-link";
import { publicOrgProfileRoute } from "./org-profile";
import { publicOrgStorefrontRoute } from "./org-storefront";
import { openGraphImageRoute } from "./open-graph-image";
import { pricingRoute } from "./pricing";
import { sharePreviewRoute } from "./share-preview";
import { publicShopCatalogRoute } from "./shop-catalog";
import { publicShortLinkRoute } from "./short-link";
import { publicStorageShareLinkRoute } from "./storage-share-link";
import { publicStorefrontAuthRoute } from "./storefront-auth";
import { versionRoute } from "./version";
import { webhookBuyMeACoffeeRoute } from "./webhook-buymeacoffee";
import { webhookStripeRoute } from "./webhook-stripe";

const router = new Hono<AppEnv>()
  .use("*", async (c, next) => {
    await next();
    if (!c.res.headers.has("Cache-Control")) {
      c.res.headers.set("Cache-Control", UNCACHED_PUBLIC_ROUTE_CACHE_CONTROL);
    }
    recordPublicRouteUsage(
      usageEndpointOf(c.req.method, c.req.path),
      c.res.status === 429,
    );
  })
  .route("/", versionRoute)
  .route("/", publicGamesRoute)
  .route("/", firmwareReleasesRoute)
  .route("/", publicMetricsRoute)
  .route("/", publicMonitorLinkRoute)
  .route("/", publicStorageShareLinkRoute)
  .route("/", publicCardShareLinkRoute)
  .route("/", publicShopCatalogRoute)
  .route("/", publicOrgProfileRoute)
  .route("/", publicStorefrontAuthRoute)
  .route("/", publicOrgStorefrontRoute)
  .route("/", sharePreviewRoute)
  .route("/", openGraphImageRoute)
  .route("/", publicShortLinkRoute)
  .route("/", pricingRoute)
  .route("/", publicPiLinkRoute)
  .route("/", healthRoute)
  .route("/", webhookBuyMeACoffeeRoute)
  .route("/", webhookStripeRoute);

export { router as publicRouter };
