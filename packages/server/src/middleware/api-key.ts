import { API_KEY_PREFIX, PUBLIC_API_KEY_HEADER } from "@magic-vault/shared";
import { createMiddleware } from "hono/factory";
import { resolveApiKey } from "../lib/api-key-resolution";
import { hashApiKey } from "../lib/api-keys";
import { recordApiKeyUsage } from "../lib/api-usage";
import {
  API_ACCESS_UPGRADE_MESSAGE,
  PUBLIC_API_READ_ONLY_KEY,
} from "../lib/constants/api-keys";
import type { ApiKeyEnv } from "../lib/interfaces/api-keys";
import { consumeRateLimit } from "../lib/public-api/rate-limit";
import { apiError } from "../lib/public-api/responses";

function secondsUntil(at: number): number {
  return Math.max(Math.ceil((at - Date.now()) / 1000), 0);
}

export const requireApiKey = createMiddleware<ApiKeyEnv>(async (c, next) => {
  const token = c.req.header(PUBLIC_API_KEY_HEADER)?.trim() ?? "";
  if (!token.startsWith(API_KEY_PREFIX)) {
    return apiError(c, 401, "unauthorized", "Missing or invalid API key.");
  }
  const keyHash = hashApiKey(token);
  const resolution = await resolveApiKey(keyHash);
  if (!resolution.key) {
    if (resolution.lookupsThrottledUntil !== null) {
      c.header("Retry-After", String(secondsUntil(resolution.lookupsThrottledUntil)));
      return apiError(
        c,
        429,
        "rate_limited",
        "Too many requests. Slow down and retry.",
      );
    }
    return apiError(c, 401, "unauthorized", "Missing or invalid API key.");
  }
  const { key } = resolution;
  const rate = consumeRateLimit(keyHash);
  recordApiKeyUsage(keyHash, c.req.method, c.req.path, !rate.allowed);
  const resetSeconds = secondsUntil(rate.resetAt);
  c.header("X-RateLimit-Limit", String(rate.limit));
  c.header("X-RateLimit-Remaining", String(rate.remaining));
  c.header("X-RateLimit-Reset", String(resetSeconds));
  if (!rate.allowed) {
    c.header("Retry-After", String(resetSeconds));
    return apiError(
      c,
      429,
      "rate_limited",
      "Too many requests. Slow down and retry.",
    );
  }
  if (!key.apiAccessAllowed) {
    return apiError(c, 403, "forbidden", API_ACCESS_UPGRADE_MESSAGE);
  }
  c.set("orgId", key.orgId);
  c.set("apiKeyGuid", key.guid);
  c.set("apiKeyScope", key.scope);
  await next();
});

export const requireWriteScope = createMiddleware<ApiKeyEnv>(
  async (c, next) => {
    if (c.get("apiKeyScope") !== "read_write") {
      return apiError(c, 403, "forbidden", PUBLIC_API_READ_ONLY_KEY);
    }
    await next();
  },
);
