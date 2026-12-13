import { Hono } from "hono";
import { getStatus, removeQueuedSync } from "../../lib/sync-job";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";

export const syncQueueRoute = new Hono<AppEnv>().delete(
  "/sync/queue/:id",
  requireAuth,
  requireRole("admin"),
  (c) => {
    removeQueuedSync(c.req.param("id"));
    return c.json({ success: true, data: getStatus() });
  },
);
