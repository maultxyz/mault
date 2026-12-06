import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { webhookEndpoints } from "../../db/schema";
import {
  WEBHOOK_MANAGER_ROLES,
  WEBHOOK_TEST_DISABLED_MESSAGE,
  WEBHOOK_TEST_RATE_LIMIT_MAX_ENTRIES,
  WEBHOOK_TEST_RATE_LIMIT_REQUESTS,
  WEBHOOK_TEST_RATE_LIMIT_WINDOW_MS,
  WEBHOOK_TEST_RATE_LIMITED_MESSAGE,
  WEBHOOK_UPGRADE_MESSAGE,
} from "../../lib/constants/webhooks";
import { orgHasFeature } from "../../lib/plan-config";
import { createRateLimiter } from "../../lib/public-api/rate-limit";
import { sendTestWebhook } from "../../lib/webhooks/endpoints";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";

const consumeWebhookTestRateLimit = createRateLimiter({
  requests: WEBHOOK_TEST_RATE_LIMIT_REQUESTS,
  windowMs: WEBHOOK_TEST_RATE_LIMIT_WINDOW_MS,
  maxEntries: WEBHOOK_TEST_RATE_LIMIT_MAX_ENTRIES,
});

export const testWebhookRoute = new Hono<AppEnv>().post(
  "/:guid/test",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    if (!WEBHOOK_MANAGER_ROLES.includes(c.get("orgRole"))) {
      return c.json({
        success: false,
        message: "Only organization owners and admins can test webhooks.",
      });
    }
    const lookup = await authQuery(c.get("jwtClaims"), async (tx) => {
      if (!(await orgHasFeature(tx, orgId, "apiAccess"))) {
        return { message: WEBHOOK_UPGRADE_MESSAGE };
      }
      const target = await tx.query.webhookEndpoints.findFirst({
        where: and(
          eq(webhookEndpoints.guid, c.req.param("guid")),
          eq(webhookEndpoints.orgId, orgId),
        ),
        columns: { id: true, url: true, secret: true, disabledAt: true },
      });
      if (!target) return { message: "Webhook not found." };
      if (target.disabledAt) return { message: WEBHOOK_TEST_DISABLED_MESSAGE };
      return { target };
    });
    const { target } = lookup;
    if (!target) {
      return c.json({ success: false, message: lookup.message });
    }
    if (!consumeWebhookTestRateLimit(orgId).allowed) {
      return c.json({ success: false, message: WEBHOOK_TEST_RATE_LIMITED_MESSAGE });
    }
    const data = await sendTestWebhook({ id: target.id, url: target.url, secret: target.secret });
    return c.json({ success: true, data });
  },
);
