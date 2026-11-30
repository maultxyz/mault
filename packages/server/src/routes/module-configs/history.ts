import type { ModuleConfig } from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { loadAuditHistory } from "../../lib/audit/audit-log";
import { CONFIG_HISTORY_LIMITS } from "../../lib/constants/audit";
import { getDeviceByGuid } from "../../lib/devices";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";

export const moduleConfigHistoryRoute = new Hono<AppEnv>().get(
  "/history",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const device = await getDeviceByGuid(tx, orgId, deviceGuid);
      if (!device) return { success: false, message: "Device not found." };
      const rows = await loadAuditHistory(tx, {
        orgId,
        entityType: "moduleConfig",
        entityId: device.id,
        limit: CONFIG_HISTORY_LIMITS.moduleConfig,
      });
      return {
        success: true,
        message: "Loaded history.",
        data: rows.map((row) => {
          const config = row.after as ModuleConfig;
          return {
            guid: row.guid,
            moduleNumber: config.moduleNumber,
            calibration: config.calibration,
            createdAt: row.createdAt.toISOString(),
          };
        }),
      };
    });
    return c.json(result);
  },
);
