import {
  apiMarkTcgplayerListedBodySchema,
  apiTcgplayerPricesSentBodySchema,
  apiTcgplayerListingsQuerySchema,
  PRICE_SOURCE_FIELDS,
  TCGPLAYER_MARKETPLACE_KEY,
  type TcgplayerListing,
} from "@magic-vault/shared";
import type { Handler } from "hono";
import { apiKeyQuery, db } from "../../db";
import { auditedApiKeyQuery } from "../../lib/audit/audited-query";
import {
  PUBLIC_API_BUSINESS_TOOLS_REQUIRED,
  PUBLIC_API_TCGPLAYER_NEEDS_USD,
  TCGPLAYER_LISTING_CURRENCY,
  TCGPLAYER_LISTINGS_CACHE_MAX_ENTRIES,
  TCGPLAYER_LISTINGS_CACHE_TTL_MS,
} from "../../lib/constants/api-keys";
import type { ApiKeyEnv } from "../../lib/interfaces/api-keys";
import { createOrgReadCache } from "../../lib/org-read-cache";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { orgHasFeature } from "../../lib/plan-config";
import { recordMarketplaceActivity } from "../../lib/marketplace-sync/org-marketplaces";
import { loadOrgPricing } from "../../lib/price-source";
import { emitCollectionCardsChanged } from "../../lib/session-stream";
import { parsePublicApiInput } from "../../lib/public-api/pagination";
import { apiError, toCompleteApiList } from "../../lib/public-api/responses";
import {
  loadTcgplayerListings,
  loadTcgplayerRecentlyListed,
  markTcgplayerListed,
  recordTcgplayerPricesSent,
} from "../../lib/tcgplayer-listings";

const tcgplayerListingsCache = createOrgReadCache<TcgplayerListing[] | null>(
  "v1.tcgplayer-listings",
  TCGPLAYER_LISTINGS_CACHE_TTL_MS,
  TCGPLAYER_LISTINGS_CACHE_MAX_ENTRIES,
);

async function hasBusinessTools(orgId: string): Promise<boolean> {
  if (!isFeatureEnabled("marketplaceListings", { orgId, isStaff: false })) return false;
  return db.transaction((tx) => orgHasFeature(tx, orgId, "businessTools"));
}

export const listTcgplayerListingsHandler: Handler<ApiKeyEnv> = async (c) => {
  const orgId = c.get("orgId");
  const query = parsePublicApiInput(apiTcgplayerListingsQuerySchema, c.req.query());
  if (!(await hasBusinessTools(orgId))) {
    return apiError(c, 403, "forbidden", PUBLIC_API_BUSINESS_TOOLS_REQUIRED);
  }
  const result = await tcgplayerListingsCache.get(orgId, query.collection ?? "", () =>
    apiKeyQuery(orgId, async (tx) => {
      const pricing = await loadOrgPricing(tx, orgId);
      if (PRICE_SOURCE_FIELDS[pricing.source].currency !== TCGPLAYER_LISTING_CURRENCY) return null;
      return loadTcgplayerListings(tx, orgId, pricing, query.collection);
    }),
  );
  if (!result) return apiError(c, 400, "bad_request", PUBLIC_API_TCGPLAYER_NEEDS_USD);
  return c.json(toCompleteApiList(result));
};

export const getTcgplayerRecentlyListedHandler: Handler<ApiKeyEnv> = async (c) => {
  const orgId = c.get("orgId");
  if (!(await hasBusinessTools(orgId))) {
    return apiError(c, 403, "forbidden", PUBLIC_API_BUSINESS_TOOLS_REQUIRED);
  }
  const recentlyListed = await apiKeyQuery(orgId, (tx) => loadTcgplayerRecentlyListed(tx, orgId, new Date()));
  return c.json(recentlyListed);
};

export const markTcgplayerListedHandler: Handler<ApiKeyEnv> = async (c) => {
  const orgId = c.get("orgId");
  const body = parsePublicApiInput(
    apiMarkTcgplayerListedBodySchema,
    await c.req.json().catch(() => null),
  );
  if (!(await hasBusinessTools(orgId))) {
    return apiError(c, 403, "forbidden", PUBLIC_API_BUSINESS_TOOLS_REQUIRED);
  }
  const marked = await auditedApiKeyQuery(c, async (tx, audit) => {
    const result = await markTcgplayerListed(tx, audit, orgId, body.card_ids, new Date());
    await recordMarketplaceActivity(tx, orgId, TCGPLAYER_MARKETPLACE_KEY, "listing", null);
    return result;
  });
  for (const collectionGuid of marked.collectionGuids) emitCollectionCardsChanged(orgId, collectionGuid);
  return c.json({ object: "tcgplayer_listed", updated: marked.updated });
};

export const recordTcgplayerPricesSentHandler: Handler<ApiKeyEnv> = async (c) => {
  const orgId = c.get("orgId");
  const body = parsePublicApiInput(
    apiTcgplayerPricesSentBodySchema,
    await c.req.json().catch(() => null),
  );
  if (!(await hasBusinessTools(orgId))) {
    return apiError(c, 403, "forbidden", PUBLIC_API_BUSINESS_TOOLS_REQUIRED);
  }
  const recorded = await auditedApiKeyQuery(c, async (tx) => {
    const result = await recordTcgplayerPricesSent(tx, orgId, body.prices);
    await recordMarketplaceActivity(tx, orgId, TCGPLAYER_MARKETPLACE_KEY, "priceUpdates", null);
    return result;
  });
  for (const collectionGuid of recorded.collectionGuids) emitCollectionCardsChanged(orgId, collectionGuid);
  return c.json({ object: "tcgplayer_prices_sent", updated: recorded.updated });
};
