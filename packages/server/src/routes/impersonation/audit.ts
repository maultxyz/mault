import { PLATFORM_STAFF_ROLES } from "@magic-vault/shared";
import { desc } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import { impersonationAudit } from "../../db/schema";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";

export const impersonationAuditRoute = new Hono<AppEnv>().get(
  "/impersonation-audit",
  requireAuth,
  requireRole(...PLATFORM_STAFF_ROLES),
  async (c) => {
    const rows = await db
      .select({
        guid: impersonationAudit.guid,
        adminEmail: impersonationAudit.adminEmail,
        targetEmail: impersonationAudit.targetEmail,
        startedAt: impersonationAudit.startedAt,
        endedAt: impersonationAudit.endedAt,
        allowsEdits: impersonationAudit.allowsEdits,
      })
      .from(impersonationAudit)
      .orderBy(desc(impersonationAudit.startedAt))
      .limit(50);

    return c.json({ success: true, data: rows });
  },
);
