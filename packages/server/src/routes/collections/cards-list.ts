import { Hono } from "hono";
import { authReadQuery } from "../../db";
import { cardQueryParamsForConditionScaleAudience } from "../../lib/condition-scale";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { readCardsPage } from "./cards-read";

export const listCollectionCardsRoute = new Hono<AppEnv>().get(
  "/:guid/cards",
  requireAuth,
  requireOrg,
  async (c) => {
    const data = await readCardsPage(
      (fn) => authReadQuery(c.get("jwtClaims"), fn),
      c.req.param("guid"),
      c.get("orgId"),
      await cardQueryParamsForConditionScaleAudience(c),
    );
    if (!data) {
      return c.json({ success: false, message: "Collection not found." });
    }
    return c.json({ success: true, data });
  },
);
