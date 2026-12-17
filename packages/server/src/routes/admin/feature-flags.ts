import {
  PLATFORM_STAFF_ROLES,
  type AdminFeatureFlagsResponse,
  type FeatureFlagSettings,
} from "@magic-vault/shared";
import { Hono } from "hono";
import {
  loadFeatureFlagRolloutChangedAt,
  parseFeatureFlagSettings,
  refreshFeatureFlags,
  saveFeatureFlags,
} from "../../lib/feature-flags";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";

async function toResponse(flags: FeatureFlagSettings): Promise<AdminFeatureFlagsResponse> {
  return { flags, rolloutChangedAt: await loadFeatureFlagRolloutChangedAt() };
}

export const featureFlagsRoute = new Hono<AppEnv>()
  .get("/feature-flags", requireAuth, requireRole(...PLATFORM_STAFF_ROLES), async (c) => {
    return c.json({ success: true, data: await toResponse(await refreshFeatureFlags()) });
  })
  .put("/feature-flags", requireAuth, requireRole("admin"), async (c) => {
    const settings = parseFeatureFlagSettings(await c.req.json().catch(() => null));
    if (!settings) {
      return c.json({ success: false, message: "Invalid feature flags." }, 400);
    }
    return c.json({ success: true, data: await toResponse(await saveFeatureFlags(settings)) });
  });
