import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import {
  PUBLIC_API_RATE_LIMIT_MAX_ENTRIES,
  PUBLIC_VISITOR_RATE_LIMIT_REQUESTS,
  PUBLIC_VISITOR_RATE_LIMIT_WINDOW_MS,
  PUBLIC_VISITOR_RATE_LIMITED_MESSAGE,
} from "./constants/rate-limit";
import {
  SHARE_LINK_RATE_LIMIT_REQUESTS,
  SHARE_LINK_RATE_LIMIT_REQUESTS_WITH_VISITOR_LIMIT,
  SHARE_LINK_RATE_LIMIT_WINDOW_MS,
  SHARE_LINK_RATE_LIMITED_MESSAGE,
} from "./constants/api-keys";
import type { RateLimitResult } from "./interfaces/public-api";
import { createRateLimiter } from "./public-api/rate-limit";
import { visitorAddressKey } from "./visitor-address";

const consumeShareLinkRateLimit = createRateLimiter({
  requests: SHARE_LINK_RATE_LIMIT_REQUESTS,
  windowMs: SHARE_LINK_RATE_LIMIT_WINDOW_MS,
  maxEntries: PUBLIC_API_RATE_LIMIT_MAX_ENTRIES,
});

const consumeShareLinkBackstopRateLimit = createRateLimiter({
  requests: SHARE_LINK_RATE_LIMIT_REQUESTS_WITH_VISITOR_LIMIT,
  windowMs: SHARE_LINK_RATE_LIMIT_WINDOW_MS,
  maxEntries: PUBLIC_API_RATE_LIMIT_MAX_ENTRIES,
});

const consumeVisitorRateLimit = createRateLimiter({
  requests: PUBLIC_VISITOR_RATE_LIMIT_REQUESTS,
  windowMs: PUBLIC_VISITOR_RATE_LIMIT_WINDOW_MS,
  maxEntries: PUBLIC_API_RATE_LIMIT_MAX_ENTRIES,
});

function rejectionFor(c: Context, rate: RateLimitResult, message: string): Response | null {
  if (rate.allowed) return null;
  c.header(
    "Retry-After",
    String(Math.max(Math.ceil((rate.resetAt - Date.now()) / 1000), 0)),
  );
  return c.json({ success: false, message }, 429);
}

export function rejectWhenVisitorRateLimited(c: Context): Response | null {
  const visitorKey = visitorAddressKey(c);
  if (!visitorKey) return null;
  return rejectionFor(c, consumeVisitorRateLimit(visitorKey), PUBLIC_VISITOR_RATE_LIMITED_MESSAGE);
}

export function rejectWhenShareLinkRateLimited(
  c: Context,
  token: string,
): Response | null {
  const visitorRejection = rejectWhenVisitorRateLimited(c);
  if (visitorRejection) return visitorRejection;
  const consumeLinkRateLimit = visitorAddressKey(c)
    ? consumeShareLinkBackstopRateLimit
    : consumeShareLinkRateLimit;
  return rejectionFor(c, consumeLinkRateLimit(token), SHARE_LINK_RATE_LIMITED_MESSAGE);
}

export const shareLinkRateLimit = createMiddleware(async (c, next) => {
  const token = c.req.query("token");
  if (token) {
    const rejection = rejectWhenShareLinkRateLimited(c, token);
    if (rejection) return rejection;
  }
  await next();
});
