import { and, eq } from "drizzle-orm";
import { authQuery } from "../db";
import { collections, games } from "../db/schema";
import {
  COLLECTION_SCOPE_CACHE_MAX_ENTRIES,
  COLLECTION_SCOPE_CACHE_TTL_MS,
} from "./constants/scan-event-read-caches";
import type { CachedCollectionScope } from "./interfaces/scan-event-read-caches";
import { createOrgReadCache } from "./org-read-cache";

const collectionScopeCache = createOrgReadCache<CachedCollectionScope | null>(
  "org.collectionScope",
  COLLECTION_SCOPE_CACHE_TTL_MS,
  COLLECTION_SCOPE_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true },
);

export function loadCachedCollectionScope(
  jwtClaims: string,
  orgId: string,
  collectionGuid: string,
): Promise<CachedCollectionScope | null> {
  return collectionScopeCache.get(orgId, collectionGuid, async () => {
    const [row] = await authQuery(jwtClaims, (tx) =>
      tx
        .select({ gameKey: games.key, lang: collections.lang })
        .from(collections)
        .leftJoin(games, eq(games.id, collections.gameId))
        .where(
          and(
            eq(collections.guid, collectionGuid),
            eq(collections.orgId, orgId),
            eq(collections.isDeleted, false),
          ),
        )
        .limit(1),
    );
    return row ?? null;
  });
}
