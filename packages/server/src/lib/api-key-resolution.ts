import { and, eq, isNull, lt, or } from "drizzle-orm";
import { db } from "../db";
import { orgApiKeys } from "../db/schema";
import { toApiKeyScope } from "./api-keys";
import {
  API_KEY_FAILED_LOOKUP_LIMIT_KEY,
  API_KEY_FAILED_LOOKUP_LIMIT_REQUESTS,
  API_KEY_FAILED_LOOKUP_LIMIT_WINDOW_MS,
  API_KEY_LAST_USED_WRITE_CACHE_MAX_ENTRIES,
  API_KEY_LAST_USED_WRITE_INTERVAL_MS,
  API_KEY_RECENTLY_VALID_TTL_MS,
  API_KEY_RESOLVED_CACHE_MAX_ENTRIES,
  API_KEY_RESOLVED_CACHE_TTL_MS,
  API_KEY_UNKNOWN_CACHE_MAX_ENTRIES,
  API_KEY_UNKNOWN_CACHE_TTL_MS,
} from "./constants/api-keys";
import type { ApiKeyResolution, ResolvedApiKey } from "./interfaces/api-keys";
import { orgHasFeature } from "./plan-config";
import { createRateLimiter } from "./public-api/rate-limit";
import { createTtlCache } from "./ttl-cache";

const resolvedApiKeysByHash = createTtlCache<ResolvedApiKey>({
  name: "api-keys.resolved",
  ttlMs: API_KEY_RESOLVED_CACHE_TTL_MS,
  maxEntries: API_KEY_RESOLVED_CACHE_MAX_ENTRIES,
  hasSecretKeys: true,
});

const unknownApiKeyHashes = createTtlCache<true>({
  name: "api-keys.unknown",
  ttlMs: API_KEY_UNKNOWN_CACHE_TTL_MS,
  maxEntries: API_KEY_UNKNOWN_CACHE_MAX_ENTRIES,
  hasSecretKeys: true,
});

const recentlyValidApiKeyHashes = createTtlCache<true>({
  name: "api-keys.recently-valid",
  ttlMs: API_KEY_RECENTLY_VALID_TTL_MS,
  maxEntries: API_KEY_RESOLVED_CACHE_MAX_ENTRIES,
  hasSecretKeys: true,
});

const lastUsedWritesByKeyId = createTtlCache<true>({
  name: "api-keys.last-used-writes",
  ttlMs: API_KEY_LAST_USED_WRITE_INTERVAL_MS,
  maxEntries: API_KEY_LAST_USED_WRITE_CACHE_MAX_ENTRIES,
});

const consumeFailedApiKeyLookup = createRateLimiter({
  requests: API_KEY_FAILED_LOOKUP_LIMIT_REQUESTS,
  windowMs: API_KEY_FAILED_LOOKUP_LIMIT_WINDOW_MS,
  maxEntries: 1,
});

let failedApiKeyLookupsBlockedUntil = 0;

async function loadApiKey(keyHash: string): Promise<ResolvedApiKey | null> {
  return db.transaction(async (tx) => {
    const [key] = await tx
      .select({
        id: orgApiKeys.id,
        guid: orgApiKeys.guid,
        orgId: orgApiKeys.orgId,
        scope: orgApiKeys.scope,
      })
      .from(orgApiKeys)
      .where(
        and(
          eq(orgApiKeys.keyHash, keyHash),
          isNull(orgApiKeys.revokedAt),
        ),
      )
      .limit(1);
    if (!key) return null;
    const keyIdText = String(key.id);
    if (!lastUsedWritesByKeyId.get(keyIdText)) {
      lastUsedWritesByKeyId.set(keyIdText, true);
      const now = new Date();
      await tx
        .update(orgApiKeys)
        .set({ lastUsedAt: now })
        .where(
          and(
            eq(orgApiKeys.id, key.id),
            or(
              isNull(orgApiKeys.lastUsedAt),
              lt(
                orgApiKeys.lastUsedAt,
                new Date(now.getTime() - API_KEY_LAST_USED_WRITE_INTERVAL_MS),
              ),
            ),
          ),
        );
    }
    return {
      guid: key.guid,
      orgId: key.orgId,
      scope: toApiKeyScope(key.scope),
      apiAccessAllowed: await orgHasFeature(tx, key.orgId, "apiAccess"),
    };
  });
}

export async function resolveApiKey(keyHash: string): Promise<ApiKeyResolution> {
  const cachedKey = resolvedApiKeysByHash.get(keyHash);
  if (cachedKey) return { key: cachedKey };
  if (unknownApiKeyHashes.get(keyHash)) {
    return { key: null, lookupsThrottledUntil: null };
  }
  if (Date.now() < failedApiKeyLookupsBlockedUntil && !recentlyValidApiKeyHashes.get(keyHash)) {
    return { key: null, lookupsThrottledUntil: failedApiKeyLookupsBlockedUntil };
  }
  const key = await loadApiKey(keyHash);
  if (key) {
    resolvedApiKeysByHash.set(keyHash, key);
    recentlyValidApiKeyHashes.set(keyHash, true);
    return { key };
  }
  unknownApiKeyHashes.set(keyHash, true);
  const failedLookups = consumeFailedApiKeyLookup(API_KEY_FAILED_LOOKUP_LIMIT_KEY);
  if (!failedLookups.allowed) failedApiKeyLookupsBlockedUntil = failedLookups.resetAt;
  return { key: null, lookupsThrottledUntil: null };
}

export function forgetResolvedApiKey(keyHash: string): void {
  resolvedApiKeysByHash.deleteWhere((cachedKeyHash) => cachedKeyHash === keyHash);
  recentlyValidApiKeyHashes.deleteWhere((cachedKeyHash) => cachedKeyHash === keyHash);
}
