import { createHash } from "node:crypto";
import {
  PUBLIC_API_RATE_LIMIT_MAX_ENTRIES,
  PUBLIC_API_RATE_LIMIT_REQUESTS,
  PUBLIC_API_RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_KEY_MAX_LENGTH,
} from "../constants/rate-limit";
import type {
  RateLimiterConfig,
  RateLimitResult,
  RateLimitWindow,
} from "../interfaces/public-api";

function boundedKey(key: string): string {
  return key.length > RATE_LIMIT_KEY_MAX_LENGTH
    ? createHash("sha256").update(key).digest("base64url")
    : key;
}

export function createRateLimiter({
  requests,
  windowMs,
  maxEntries,
}: RateLimiterConfig): (key: string) => RateLimitResult {
  const windows = new Map<string, RateLimitWindow>();

  const dropExpiredFromOldest = (now: number) => {
    for (const [key, window] of windows) {
      if (now - window.startedAt < windowMs) return;
      windows.delete(key);
    }
  };

  const dropOldestOverCapacity = () => {
    for (const key of windows.keys()) {
      if (windows.size <= maxEntries) return;
      windows.delete(key);
    }
  };

  return (rawKey) => {
    const now = Date.now();
    const key = boundedKey(rawKey);
    dropExpiredFromOldest(now);
    let window = windows.get(key);
    if (!window) {
      window = { startedAt: now, count: 0 };
      windows.set(key, window);
      dropOldestOverCapacity();
    }
    window.count += 1;
    return {
      allowed: window.count <= requests,
      limit: requests,
      remaining: Math.max(requests - window.count, 0),
      resetAt: window.startedAt + windowMs,
    };
  };
}

export const consumeRateLimit = createRateLimiter({
  requests: PUBLIC_API_RATE_LIMIT_REQUESTS,
  windowMs: PUBLIC_API_RATE_LIMIT_WINDOW_MS,
  maxEntries: PUBLIC_API_RATE_LIMIT_MAX_ENTRIES,
});
