import { createMiddleware } from "hono/factory";
import {
  EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL,
  UNCACHED_PUBLIC_ROUTE_CACHE_CONTROL,
} from "../lib/constants/http-caching";
import { PUBLIC_API_PATH_PREFIX } from "../lib/constants/api-keys";
import {
  hasPriceSourceUnknownToOldStoreApps,
  knowsEveryPriceSource,
  withPriceSourcesForOldStoreApps,
} from "../lib/client-price-sources";
import type { AppEnv } from "./auth";

export const priceSourcesForOldStoreApps = createMiddleware<AppEnv>(async (c, next) => {
  await next();
  if (c.req.path.startsWith(PUBLIC_API_PATH_PREFIX)) return;
  if (!c.res.headers.get("Content-Type")?.startsWith("application/json")) return;
  const isEdgeCached = c.res.headers.get("Cache-Control") === EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL;
  const knowsEverySource = knowsEveryPriceSource(c);
  if (knowsEverySource && !isEdgeCached) return;
  const json = await c.res.clone().text();
  if (!hasPriceSourceUnknownToOldStoreApps(json)) return;
  const headers = new Headers(c.res.headers);
  headers.delete("Content-Length");
  if (isEdgeCached) headers.set("Cache-Control", UNCACHED_PUBLIC_ROUTE_CACHE_CONTROL);
  const status = c.res.status;
  c.res = undefined;
  c.res = new Response(knowsEverySource ? json : withPriceSourcesForOldStoreApps(json), {
    status,
    headers,
  });
});
