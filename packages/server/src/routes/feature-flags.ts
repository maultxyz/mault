import type { ResolvedFeatureFlagsResponse } from "@magic-vault/shared";
import { Hono } from "hono";
import { resolvedFeatureFlags } from "../lib/feature-flags";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../middleware/auth";

export const featureFlagsRouter = new Hono<AppEnv>().get(
  "/",
  requireAuth,
  requireOrg,
  async (c) => {
    const data: ResolvedFeatureFlagsResponse = {
      featureFlags: resolvedFeatureFlags({
        orgId: c.get("orgId"),
        isStaff: await isPlatformStaff(c.get("userId")),
      }),
    };
    return c.json({ success: true, data });
  },
);
