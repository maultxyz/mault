import {
  storefrontAuthSessionRequestSchema,
  type Result,
  type StorefrontAuthSession,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { db } from "../../db";
import { userAuditRecorder } from "../../lib/audit/audit-log";
import {
  STOREFRONT_AUTH_INVALID_CODE_MESSAGE,
  STOREFRONT_AUTH_RATE_LIMIT_MAX_ENTRIES,
  STOREFRONT_AUTH_RATE_LIMIT_WINDOW_MS,
  STOREFRONT_AUTH_RATE_LIMITED_MESSAGE,
  STOREFRONT_AUTH_SESSIONS_PER_HOST_PER_MINUTE,
  STOREFRONT_AUTH_SIGN_IN_AUDIT_ACTION,
  STOREFRONT_AUTH_UNAVAILABLE_MESSAGE,
} from "../../lib/constants/storefront-auth";
import { requestHostname } from "../../lib/org-domains";
import { createRateLimiter } from "../../lib/public-api/rate-limit";
import {
  findStorefrontSignInOrgId,
  redeemStorefrontAuthCode,
  signStorefrontAuthToken,
  storefrontOriginFor,
} from "../../lib/storefront-auth";
import { getUserContact, type AppEnv } from "../../middleware/auth";

const consumeSessionRateLimit = createRateLimiter({
  requests: STOREFRONT_AUTH_SESSIONS_PER_HOST_PER_MINUTE,
  windowMs: STOREFRONT_AUTH_RATE_LIMIT_WINDOW_MS,
  maxEntries: STOREFRONT_AUTH_RATE_LIMIT_MAX_ENTRIES,
});

export const publicStorefrontAuthRoute = new Hono<AppEnv>().post("/storefront-auth/sessions", async (c) => {
  const input = storefrontAuthSessionRequestSchema.safeParse(await c.req.json().catch(() => null));
  const hostname = requestHostname(c);
  if (!input.success || !hostname) {
    return c.json({ success: false, message: STOREFRONT_AUTH_INVALID_CODE_MESSAGE }, 400);
  }
  if (!consumeSessionRateLimit(hostname).allowed) {
    return c.json({ success: false, message: STOREFRONT_AUTH_RATE_LIMITED_MESSAGE }, 429);
  }
  const orgId = await findStorefrontSignInOrgId(hostname);
  if (!orgId) return c.json({ success: false, message: STOREFRONT_AUTH_UNAVAILABLE_MESSAGE }, 404);
  const userId = await redeemStorefrontAuthCode(
    input.data.code,
    input.data.codeVerifier,
    storefrontOriginFor(hostname),
  );
  if (!userId) return c.json({ success: false, message: STOREFRONT_AUTH_INVALID_CODE_MESSAGE }, 401);
  const [signed, contact] = await Promise.all([
    signStorefrontAuthToken(userId, hostname),
    getUserContact(userId),
  ]);
  await userAuditRecorder(db, orgId, userId).record({
    entityType: "orgProfile",
    entityId: orgId,
    action: STOREFRONT_AUTH_SIGN_IN_AUDIT_ACTION,
    details: { hostname },
  });
  const result: Result<StorefrontAuthSession> = {
    success: true,
    message: "Signed in.",
    data: {
      token: signed.token,
      expiresAt: signed.expiresAt.toISOString(),
      user: { id: userId, name: contact.name, email: contact.email },
    },
  };
  return c.json(result);
});
