import { Hono } from "hono";
import { getOwnAuth } from "../../auth/own-auth-instance";
import { db } from "../../db";
import { getOrCreateDevice } from "../../lib/devices";
import { rejectAccountChangesWhileImpersonating, requireAuth, type AppEnv } from "../../middleware/auth";
import { enforceRateLimit } from "own-auth";
import { getOwnAuthRateLimitStore } from "../../auth/own-auth-rate-limits";
import {
  LOCAL_AUTH_MAX_OWNED_ORGANIZATIONS_PER_USER,
  LOCAL_AUTH_ORGANIZATION_CREATE_RATE_LIMIT_KEY_PREFIX,
  LOCAL_AUTH_ORGANIZATION_CREATE_RATE_LIMIT_REQUESTS,
  LOCAL_AUTH_ORGANIZATION_CREATE_RATE_LIMIT_WINDOW_MS,
  LOCAL_AUTH_OWNED_ORGANIZATION_LIMIT_MESSAGE,
} from "../../lib/constants/auth";
import { authErrorResponse, countOwnedOrganisations } from "./shared";

export const addOrganizationRoute = new Hono<AppEnv>().post(
  "/organizations",
  requireAuth,
  rejectAccountChangesWhileImpersonating,
  async (c) => {
    const { name } = await c.req.json<{ name?: string }>();
    if (!name) {
      return c.json({ success: false, message: "Name is required." }, 400);
    }
    const userId = c.get("userId");
    if ((await countOwnedOrganisations(userId)) >= LOCAL_AUTH_MAX_OWNED_ORGANIZATIONS_PER_USER) {
      return c.json({ success: false, message: LOCAL_AUTH_OWNED_ORGANIZATION_LIMIT_MESSAGE }, 409);
    }
    try {
      await enforceRateLimit(getOwnAuthRateLimitStore(), {
        key: `${LOCAL_AUTH_ORGANIZATION_CREATE_RATE_LIMIT_KEY_PREFIX}${userId}`,
        limit: LOCAL_AUTH_ORGANIZATION_CREATE_RATE_LIMIT_REQUESTS,
        windowMs: LOCAL_AUTH_ORGANIZATION_CREATE_RATE_LIMIT_WINDOW_MS,
      });
      const { organisation } = await getOwnAuth().createOrganisation({
        name,
        ownerUserId: userId,

      });

      await db.transaction((tx) => getOrCreateDevice(tx, organisation.id));
      return c.json({ success: true, data: organisation });
    } catch (err) {
      const { message, status } = authErrorResponse(err);
      return c.json({ success: false, message }, status);
    }
  },
);
