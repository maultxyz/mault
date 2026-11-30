import type { BinRoute } from "@magic-vault/shared";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { binRoutes } from "../../db/schema";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { getDeviceByGuid } from "../../lib/devices";
import {
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { buildRoutes } from "./shared";
import { toBinRoute } from "./shared";

export const editBinRouteRoute = new Hono<AppEnv>().put(
  "/:binNumber",
  requireAuth,
  requireOrg,
  rejectWhileImpersonating,
  async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const binNumber = parseInt(c.req.param("binNumber"));
    const route = await c.req.json<BinRoute>();
    const result = await auditedQuery(c, async (tx, audit) => {
      const device = await getDeviceByGuid(tx, orgId, deviceGuid);
      if (!device) return { success: false, message: "Device not found." };
      const values = {
        binNumber,
        module: route.module,
        direction: route.direction,
        orgId,
        deviceId: device.id,
      };

      await tx
        .insert(binRoutes)
        .values(values)
        .onConflictDoUpdate({
          target: [binRoutes.deviceId, binRoutes.binNumber],
          set: { ...values, isDeleted: false, updatedAt: new Date() },
        });

      await audit.record({
        entityType: "binRoute",
        entityId: device.id,
        action: CONFIG_AUDIT_ACTIONS.binRoute.updated,
        after: toBinRoute(values),
      });

      const rows = await tx.query.binRoutes.findMany({
        where: (t, { eq, and }) =>
          and(eq(t.deviceId, device.id), eq(t.isDeleted, false)),
      });
      return {
        success: true,
        message: "Saved bin route.",
        data: buildRoutes(device.moduleCount, rows),
      };
    });
    return c.json(result);
  },
);
