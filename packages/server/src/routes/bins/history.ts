import type { BinConfig } from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { loadAuditHistory } from "../../lib/audit/audit-log";
import { CONFIG_HISTORY_LIMITS } from "../../lib/constants/audit";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";

export const binSetHistoryRoute = new Hono<AppEnv>().get(
  "/history",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const setGuid = c.req.query("setGuid");
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const rows = await loadAuditHistory(tx, {
        orgId,
        entityType: "binSet",
        entityId: setGuid || undefined,
        limit: CONFIG_HISTORY_LIMITS.binSet,
      });
      return {
        success: true,
        message: "Loaded history.",
        data: rows.map((row) => ({
          guid: row.guid,
          binSetGuid: row.entityId,
          snapshot: row.after as BinConfig[],
          createdAt: row.createdAt.toISOString(),
        })),
      };
    });
    return c.json(result);
  },
);
