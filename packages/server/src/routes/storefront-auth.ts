import {
  storefrontAuthCodeRequestSchema,
  storefrontOriginHostname,
  type Result,
  type StorefrontAuthCode,
} from "@magic-vault/shared";
import { Hono } from "hono";
import {
  STOREFRONT_AUTH_CODES_PER_USER_PER_MINUTE,
  STOREFRONT_AUTH_RATE_LIMIT_MAX_ENTRIES,
  STOREFRONT_AUTH_RATE_LIMIT_WINDOW_MS,
  STOREFRONT_AUTH_RATE_LIMITED_MESSAGE,
  STOREFRONT_AUTH_UNAVAILABLE_MESSAGE,
} from "../lib/constants/storefront-auth";
import { createRateLimiter } from "../lib/public-api/rate-limit";
import {
  findStorefrontSignInOrgId,
  signStorefrontAuthCode,
  storefrontOriginFor,
} from "../lib/storefront-auth";
import {
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  type AppEnv,
} from "../middleware/auth";

const consumeCodeRateLimit = createRateLimiter({
  requests: STOREFRONT_AUTH_CODES_PER_USER_PER_MINUTE,
  windowMs: STOREFRONT_AUTH_RATE_LIMIT_WINDOW_MS,
  maxEntries: STOREFRONT_AUTH_RATE_LIMIT_MAX_ENTRIES,
});

export const storefrontAuthRouter = new Hono<AppEnv>().post(
  "/codes",
  requireAuth,
  rejectAccountChangesWhileImpersonating,
  async (c) => {
    const input = storefrontAuthCodeRequestSchema.safeParse(await c.req.json().catch(() => null));
    const hostname = input.success ? storefrontOriginHostname(input.data.origin) : null;
    if (!input.success || !hostname || input.data.origin !== storefrontOriginFor(hostname)) {
      return c.json({ success: false, message: STOREFRONT_AUTH_UNAVAILABLE_MESSAGE }, 400);
    }
    if (!consumeCodeRateLimit(c.get("userId")).allowed) {
      return c.json({ success: false, message: STOREFRONT_AUTH_RATE_LIMITED_MESSAGE }, 429);
    }
    if (!(await findStorefrontSignInOrgId(hostname))) {
      return c.json({ success: false, message: STOREFRONT_AUTH_UNAVAILABLE_MESSAGE }, 404);
    }
    const result: Result<StorefrontAuthCode> = {
      success: true,
      message: "Created.",
      data: {
        code: await signStorefrontAuthCode(c.get("userId"), input.data.origin, input.data.codeChallenge),
      },
    };
    return c.json(result);
  },
);
