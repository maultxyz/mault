import {
  isPriceSource,
  KNOWN_PRICE_SOURCES_HEADER,
  knownPriceSourcesFromHeader,
  PRICE_SOURCE_DEFINITIONS,
  priceSourceForApp,
  PRICE_SOURCES,
  type PriceSource,
} from "@magic-vault/shared";
import type { Context } from "hono";
import {
  BROWSER_USER_AGENT_PREFIX,
  PRICE_SOURCE_JSON_PATTERN,
} from "./constants/client-price-sources";

export function clientKnownPriceSources(c: Context): readonly PriceSource[] {
  if (c.req.header("User-Agent")?.startsWith(BROWSER_USER_AGENT_PREFIX)) return PRICE_SOURCES;
  return knownPriceSourcesFromHeader(c.req.header(KNOWN_PRICE_SOURCES_HEADER));
}

function namedPriceSources(json: string): PriceSource[] {
  return [...json.matchAll(PRICE_SOURCE_JSON_PATTERN)].map((match) => match[1]).filter(isPriceSource);
}

export function namesPriceSourceSomeAppsLack(json: string): boolean {
  return namedPriceSources(json).some((source) => PRICE_SOURCE_DEFINITIONS[source].fallbackForOlderApps !== null);
}

export function namesPriceSourceUnknownTo(json: string, knownSources: readonly PriceSource[]): boolean {
  return namedPriceSources(json).some((source) => !knownSources.includes(source));
}

export function withPriceSourcesForApp(json: string, knownSources: readonly PriceSource[]): string {
  return json.replace(PRICE_SOURCE_JSON_PATTERN, (whole, source: string) =>
    isPriceSource(source)
      ? whole.replace(`"${source}"`, `"${priceSourceForApp(source, knownSources)}"`)
      : whole,
  );
}

export function savedOrgPriceSource({
  requestedSource,
  storedSource,
  isReleased,
  knownSources,
}: {
  requestedSource: PriceSource | undefined;
  storedSource: PriceSource;
  isReleased: (source: PriceSource) => boolean;
  knownSources: readonly PriceSource[];
}): PriceSource {
  if (!requestedSource) return storedSource;
  if (!knownSources.includes(storedSource) && requestedSource === priceSourceForApp(storedSource, knownSources)) {
    return storedSource;
  }
  if (requestedSource !== storedSource && !isReleased(requestedSource)) return storedSource;
  return requestedSource;
}
