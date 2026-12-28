import {
  CARD_ACTIVITY_LIMIT_PARAM,
  CARD_ACTIVITY_OFFSET_PARAM,
  CARD_ACTIVITY_PAGE_SIZE,
  CARD_ACTIVITY_PAGE_SIZE_MAX,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { loadCardActivity } from "../../lib/card-activity";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { dataSectionIsOn } from "../../lib/data-sections";
import { isUuid } from "./cards-query";

export const collectionCardActivityRoute = new Hono<AppEnv>().get(
  "/:guid/cards/:scanId/activity",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const scanId = c.req.param("scanId");
    const isEnabled =
      dataSectionIsOn("changeHistory") &&
      isFeatureEnabled("cardActivity", {
        orgId,
        isStaff: await isPlatformStaff(c.get("userId")),
      });
    if (!isEnabled || !isUuid(scanId)) return c.json({ success: true, data: null });
    const offset = Math.max(Number.parseInt(c.req.query(CARD_ACTIVITY_OFFSET_PARAM) ?? "", 10) || 0, 0);
    const limit = Math.min(
      Math.max(Number.parseInt(c.req.query(CARD_ACTIVITY_LIMIT_PARAM) ?? "", 10) || CARD_ACTIVITY_PAGE_SIZE, 1),
      CARD_ACTIVITY_PAGE_SIZE_MAX,
    );
    const activity = await authQuery(c.get("jwtClaims"), (tx) =>
      loadCardActivity(tx, orgId, c.get("orgRole"), c.get("userId"), scanId, { offset, limit }),
    );
    return c.json({ success: true, data: activity });
  },
);
