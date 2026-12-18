import type { Collection } from "@magic-vault/shared";
import { Hono } from "hono";
import { authReadQuery } from "../../db";
import {
  COLLECTION_PREVIEWS_REFRESH_MS,
  COLLECTION_PREVIEWS_STALE_WHILE_REFRESHING_MS,
  COLLECTIONS_LIST_CACHE_MAX_ENTRIES,
  COLLECTIONS_LIST_CACHE_TTL_MS,
} from "../../lib/constants/collection-read-caches";
import { loadStoredCollectionCardCounts } from "../../lib/collection-card-stats";
import { createOrgReadCache } from "../../lib/org-read-cache";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { revalidateWithEtag } from "../../middleware/etag";
import { loadCollectionPreviewImages, loadCollections } from "./shared";

const collectionsListCache = createOrgReadCache<{ success: true; data: Collection[] }>(
  "org.collectionsList",
  COLLECTIONS_LIST_CACHE_TTL_MS,
  COLLECTIONS_LIST_CACHE_MAX_ENTRIES,
);

const collectionPreviewsCache = createOrgReadCache<Map<string, string[]>>(
  "org.collectionPreviews",
  COLLECTION_PREVIEWS_REFRESH_MS,
  COLLECTIONS_LIST_CACHE_MAX_ENTRIES,
  0,
  {
    isUnaffectedByScanSaves: true,
    staleWhileRefreshingMs: COLLECTION_PREVIEWS_STALE_WHILE_REFRESHING_MS,
  },
);

export const listCollectionsRoute = new Hono<AppEnv>().get(
  "/",
  requireAuth,
  requireOrg,
  revalidateWithEtag,
  async (c) => {
    const orgId = c.get("orgId");
    const result = await collectionsListCache.get(orgId, "all", async () => {
      const jwtClaims = c.get("jwtClaims");
      const storedCardCounts = await loadStoredCollectionCardCounts(orgId);
      const previewImages = await collectionPreviewsCache.get(orgId, "all", () =>
        authReadQuery(jwtClaims, (tx) => loadCollectionPreviewImages(tx, orgId)),
      );
      return authReadQuery(jwtClaims, (tx) =>
        loadCollections(tx, orgId, storedCardCounts, previewImages),
      );
    });
    return c.json(result);
  },
);
