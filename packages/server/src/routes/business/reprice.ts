import { repriceRequestSchema } from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { logActivity } from "../../lib/activity-log";
import { loadSellPriceConfig } from "../../lib/card-pricing";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
} from "../../lib/constants/business";
import { loadOrgPricing } from "../../lib/price-source";
import { runReprice } from "../../lib/reprice";
import { markRequestAsReadOnly, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { businessQuery } from "./shared";

async function handleReprice(c: Context<AppEnv>, apply: boolean) {
  const parsed = repriceRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ success: false, message: "Invalid request." }, 400);
  }
  const scope = parsed.data;
  return businessQuery(c, async (tx, access) => {
    if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
    if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
    const orgId = c.get("orgId");
    const pricing = await loadOrgPricing(tx, orgId);
    const config = await loadSellPriceConfig(tx, orgId);
    const data = await runReprice(tx, orgId, pricing, config, scope, {
      apply,
      onlyUnpriced: false,
      changeSource: "reprice",
      userId: c.get("userId"),
    });
    if (apply && data.changedCount > 0) {
      await logActivity(tx, {
        orgId,
        userId: c.get("userId"),
        action: "cards.repriced",
        summary: `${data.changedCount}`,
        details: {
          count: data.changedCount,
          totalBefore: data.totalBefore,
          totalAfter: data.totalAfter,
          currency: data.currency,
        },
      });
    }
    return { success: true, data };
  });
}

export const repriceRoute = new Hono<AppEnv>()
  .post("/reprice/preview", requireAuth, requireOrg, markRequestAsReadOnly, (c) =>
    handleReprice(c, false),
  )
  .post("/reprice/apply", requireAuth, requireOrg, (c) => handleReprice(c, true));
