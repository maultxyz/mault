import {
  KNOWN_PRICE_SOURCES_HEADER,
  priceSourceForOldStoreApps,
  PRICE_SOURCES_UNKNOWN_TO_OLD_STORE_APPS,
  type PriceSource,
} from "@magic-vault/shared";
import type { Context } from "hono";
import {
  BROWSER_USER_AGENT_PREFIX,
  PRICE_SOURCE_JSON_PATTERN,
} from "./constants/client-price-sources";

export function knowsEveryPriceSource(c: Context): boolean {
  if (c.req.header("User-Agent")?.startsWith(BROWSER_USER_AGENT_PREFIX)) return true;
  const knownSources = (c.req.header(KNOWN_PRICE_SOURCES_HEADER) ?? "").split(",").map((source) => source.trim());
  return PRICE_SOURCES_UNKNOWN_TO_OLD_STORE_APPS.every((source) => knownSources.includes(source));
}

export function hasPriceSourceUnknownToOldStoreApps(json: string): boolean {
  return [...json.matchAll(PRICE_SOURCE_JSON_PATTERN)].some((match) =>
    PRICE_SOURCES_UNKNOWN_TO_OLD_STORE_APPS.includes(match[1] as PriceSource),
  );
}

export function withPriceSourcesForOldStoreApps(json: string): string {
  return json.replace(PRICE_SOURCE_JSON_PATTERN, (whole, source: string) =>
    whole.replace(`"${source}"`, `"${priceSourceForOldStoreApps(source as PriceSource)}"`),
  );
}

export function savedOrgPriceSource({
  requestedSource,
  storedSource,
  isManapoolPriceSourceEnabled,
  knowsEverySource,
}: {
  requestedSource: PriceSource | undefined;
  storedSource: PriceSource;
  isManapoolPriceSourceEnabled: boolean;
  knowsEverySource: boolean;
}): PriceSource {
  if (!requestedSource) return storedSource;
  if (!knowsEverySource && requestedSource === priceSourceForOldStoreApps(storedSource)) return storedSource;
  if (requestedSource === "manapool" && !isManapoolPriceSourceEnabled) return storedSource;
  return requestedSource;
}
