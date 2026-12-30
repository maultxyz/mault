import { createMiddleware } from "hono/factory";
import { PUBLIC_API_PATH_PREFIX } from "../lib/constants/api-keys";
import {
  EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL,
  UNCACHED_PUBLIC_ROUTE_CACHE_CONTROL,
} from "../lib/constants/http-caching";
import {
  clientKnownPriceSources,
  namesPriceSourceSomeAppsLack,
  namesPriceSourceUnknownTo,
  withPriceSourcesForApp,
} from "../lib/client-price-sources";
import { PRICE_SOURCES } from "@magic-vault/shared";
import type { AppEnv } from "./auth";

export const priceSourcesForOlderApps = createMiddleware<AppEnv>(async (c, next) => {
  await next();
  if (c.req.path.startsWith(PUBLIC_API_PATH_PREFIX)) return;
  if (!c.res.headers.get("Content-Type")?.startsWith("application/json")) return;
  const isEdgeCached = c.res.headers.get("Cache-Control") === EDGE_CACHED_PUBLIC_READ_CACHE_CONTROL;
  const knownSources = clientKnownPriceSources(c);
  const knowsEverySource = PRICE_SOURCES.every((source) => knownSources.includes(source));
  if (knowsEverySource && !isEdgeCached) return;
  const json = await c.res.clone().text();
  const stopsEdgeCaching = isEdgeCached && namesPriceSourceSomeAppsLack(json);
  const rewrites = !knowsEverySource && namesPriceSourceUnknownTo(json, knownSources);
  if (!stopsEdgeCaching && !rewrites) return;
  const headers = new Headers(c.res.headers);
  headers.delete("Content-Length");
  if (stopsEdgeCaching) headers.set("Cache-Control", UNCACHED_PUBLIC_ROUTE_CACHE_CONTROL);
  const status = c.res.status;
  c.res = undefined;
  c.res = new Response(rewrites ? withPriceSourcesForApp(json, knownSources) : json, { status, headers });
});
