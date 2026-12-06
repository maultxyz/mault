import { AsyncLocalStorage } from "node:async_hooks";
import type { RateLimitStore } from "own-auth";
import { createPostgresRateLimitStore } from "own-auth/postgres";
import { pool } from "../db";
import {
  LOCAL_AUTH_ACCOUNT_WIDE_RATE_LIMIT_KEY_SUFFIX,
  LOCAL_AUTH_ACCOUNT_WIDE_RATE_LIMIT_MULTIPLIER,
  LOCAL_AUTH_CLIENT_SCOPED_RATE_LIMIT_ACTIONS,
  LOCAL_AUTH_RATE_LIMIT_PRUNE_EVERY_HITS,
} from "../lib/constants/auth";
import type { LocalAuthRateLimitContext } from "../lib/interfaces/auth";

export const localAuthRateLimitContextStorage =
  new AsyncLocalStorage<LocalAuthRateLimitContext>();

function clientScopedRateLimitKey(key: string): string {
  const clientAddress = localAuthRateLimitContextStorage.getStore()?.clientAddress;
  if (!clientAddress) return key;
  const isClientScoped = LOCAL_AUTH_CLIENT_SCOPED_RATE_LIMIT_ACTIONS.some((action) =>
    key.startsWith(`${action}:`),
  );
  return isClientScoped ? `${key}|${clientAddress}` : key;
}

let hitsSinceLastPrune = 0;

function pruneExpiredRateLimitsOccasionally(): void {
  hitsSinceLastPrune += 1;
  if (hitsSinceLastPrune < LOCAL_AUTH_RATE_LIMIT_PRUNE_EVERY_HITS) return;
  hitsSinceLastPrune = 0;
  pool
    .query("delete from own_auth_rate_limits where reset_at <= now()")
    .catch((error: unknown) => console.error("[own-auth] pruning rate limits failed", error));
}

let rateLimitStore: RateLimitStore | undefined;

export function getOwnAuthRateLimitStore(): RateLimitStore {
  if (!rateLimitStore) {
    const postgresStore = createPostgresRateLimitStore(pool);
    rateLimitStore = {
      async hit(key, windowMs, limit) {
        pruneExpiredRateLimitsOccasionally();
        const scopedKey = clientScopedRateLimitKey(key);
        if (scopedKey !== key) {
          const accountWide = await postgresStore.hit(
            `${key}${LOCAL_AUTH_ACCOUNT_WIDE_RATE_LIMIT_KEY_SUFFIX}`,
            windowMs,
            limit * LOCAL_AUTH_ACCOUNT_WIDE_RATE_LIMIT_MULTIPLIER,
          );
          if (!accountWide.allowed) return accountWide;
        }
        return postgresStore.hit(scopedKey, windowMs, limit);
      },
      async reset(key) {
        const scopedKey = clientScopedRateLimitKey(key);
        if (scopedKey !== key) {
          await postgresStore.reset(`${key}${LOCAL_AUTH_ACCOUNT_WIDE_RATE_LIMIT_KEY_SUFFIX}`);
        }
        await postgresStore.reset(scopedKey);
      },
    };
  }
  return rateLimitStore;
}
