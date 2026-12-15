import { Hono } from "hono";
import { authQuery } from "../../db";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { countLiveSoundRules } from "../led-rules/shared";

export const countSoundRulesRoute = new Hono<AppEnv>().get(
  "/rules/count",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const total = await authQuery(c.get("jwtClaims"), (tx) =>
      countLiveSoundRules(tx, orgId),
    );
    return c.json({ success: true, data: total });
  },
);
