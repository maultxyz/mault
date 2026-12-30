import { Hono } from "hono";
import { authReadQuery } from "../../db";
import {
  cardQueryParamsForConditionScaleAudience,
  cardsSummaryForConditionScaleAudience,
  requestAcceptsCardmarketConditions,
} from "../../lib/condition-scale";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { readCardsSummary } from "./cards-read";

export const collectionCardsSummaryRoute = new Hono<AppEnv>().get(
  "/:guid/cards/summary",
  requireAuth,
  requireOrg,
  async (c) => {
    const data = await readCardsSummary(
      (fn) => authReadQuery(c.get("jwtClaims"), fn),
      c.req.param("guid"),
      c.get("orgId"),
      await cardQueryParamsForConditionScaleAudience(c),
    );
    if (!data) {
      return c.json({ success: false, message: "Collection not found." });
    }
    return c.json({
      success: true,
      data: cardsSummaryForConditionScaleAudience(data, await requestAcceptsCardmarketConditions(c)),
    });
  },
);
