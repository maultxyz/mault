import { PLATFORM_STAFF_ROLES } from "@magic-vault/shared";
import { Hono } from "hono";
import { loadQueueOverview } from "../../lib/queue-overview";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";

export const queuesRoute = new Hono<AppEnv>().get(
  "/queues",
  requireAuth,
  requireRole(...PLATFORM_STAFF_ROLES),
  async (c) => c.json({ success: true, data: await loadQueueOverview() }),
);
