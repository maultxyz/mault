import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { binRoutes } from "../../db/schema";
import { findAuditEntry } from "../../lib/audit/audit-log";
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

export const revertBinRouteRoute = new Hono<AppEnv>().post(
  "/history/:entryGuid/revert",
  requireAuth,
  requireOrg,
  rejectWhileImpersonating,
  async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const entryGuid = c.req.param("entryGuid");
    const result = await auditedQuery(c, async (tx, audit) => {
      const device = await getDeviceByGuid(tx, orgId, deviceGuid);
      if (!device) return { success: false, message: "Device not found." };
      const auditEntry = await findAuditEntry(
        tx,
        { orgId, entityType: "binRoute", entityId: device.id },
        entryGuid,
      );
      if (!auditEntry)
        return { success: false, message: "Audit record not found." };
      const entry = toBinRoute(auditEntry.after as Parameters<typeof toBinRoute>[0]);

      const values = {
        binNumber: entry.binNumber,
        module: entry.module,
        direction: entry.direction,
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
        action: CONFIG_AUDIT_ACTIONS.binRoute.reverted,
        before: { revertedEntryGuid: entryGuid },
        after: entry,
      });

      const rows = await tx.query.binRoutes.findMany({
        where: (t, { eq, and }) =>
          and(eq(t.deviceId, device.id), eq(t.isDeleted, false)),
      });
      return {
        success: true,
        message: "Reverted bin route.",
        data: buildRoutes(device.moduleCount, rows),
      };
    });
    return c.json(result);
  },
);
