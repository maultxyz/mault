import { Hono } from "hono";
import { authQuery } from "../../db";
import { loadAuditHistory } from "../../lib/audit/audit-log";
import { CONFIG_HISTORY_LIMITS } from "../../lib/constants/audit";
import { getDeviceByGuid } from "../../lib/devices";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { toBinHeight } from "./shared";

export const binHeightHistoryRoute = new Hono<AppEnv>().get(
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
        entityType: "binHeight",
        entityId: device.id,
        limit: CONFIG_HISTORY_LIMITS.binHeight,
      });
      return {
        success: true,
        message: "Loaded history.",
        data: rows.map((row) => ({
          guid: row.guid,
          height: toBinHeight(row.after as Parameters<typeof toBinHeight>[0]),
          createdAt: row.createdAt.toISOString(),
        })),
      };
    });
    return c.json(result);
  },
);
