import { Hono } from "hono";
import { sendDiscordNotification } from "../../lib/discord";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import {
  DISCORD_CHANNEL_EDITOR_ROLES,
  DISCORD_TEST_EMBEDS,
  DISCORD_TEST_NOTIFICATION_RATE_LIMIT_MAX_ENTRIES,
  DISCORD_TEST_NOTIFICATION_RATE_LIMIT_REQUESTS,
  DISCORD_TEST_NOTIFICATION_RATE_LIMIT_WINDOW_MS,
} from "../../lib/constants/discord";
import { createRateLimiter } from "../../lib/public-api/rate-limit";

const consumeTestNotificationRateLimit = createRateLimiter({
  requests: DISCORD_TEST_NOTIFICATION_RATE_LIMIT_REQUESTS,
  windowMs: DISCORD_TEST_NOTIFICATION_RATE_LIMIT_WINDOW_MS,
  maxEntries: DISCORD_TEST_NOTIFICATION_RATE_LIMIT_MAX_ENTRIES,
});

export const testNotificationRoute = new Hono<AppEnv>().post(
  "/test",
  requireAuth,
  requireOrg,
  async (c) => {
    if (!DISCORD_CHANNEL_EDITOR_ROLES.includes(c.get("orgRole"))) {
      return c.json(
        {
          success: false,
          message: "Only organization owners and admins can send test notifications.",
        },
        400,
      );
    }
    const { type } = await c.req.json<{ type: string }>();
    const embed = DISCORD_TEST_EMBEDS[type];
    if (!embed) {
      return c.json(
        { success: false, message: "Unknown notification type." },
        400,
      );
    }
    const orgId = c.get("orgId");
    const rate = consumeTestNotificationRateLimit(orgId);
    if (!rate.allowed) {
      c.header(
        "Retry-After",
        String(Math.max(Math.ceil((rate.resetAt - Date.now()) / 1000), 0)),
      );
      return c.json(
        {
          success: false,
          message: "Too many test notifications. Wait a minute and try again.",
        },
        429,
      );
    }
    const outcome = await sendDiscordNotification(
      orgId,
      {
        ...embed,
        color: 0xed4245,
        timestamp: new Date().toISOString(),
      },
      "error",
    );
    if (outcome === "no_channel") {
      return c.json(
        {
          success: false,
          reason: outcome,
          message:
            "No error channel is set. Choose one in Settings > Discord.",
        },
        409,
      );
    }
    if (outcome === "failed") {
      return c.json(
        {
          success: false,
          reason: outcome,
          message: "The Discord bot couldn't post the test notification.",
        },
        502,
      );
    }
    return c.json({ success: true, message: "Test notification sent." });
  },
);
