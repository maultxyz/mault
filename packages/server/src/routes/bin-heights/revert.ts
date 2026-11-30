import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { binHeights } from "../../db/schema";
import { findAuditEntry } from "../../lib/audit/audit-log";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { getDeviceByGuid } from "../../lib/devices";
import {
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { toBinHeight } from "./shared";

export const revertBinHeightRoute = new Hono<AppEnv>().post(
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
        { orgId, entityType: "binHeight", entityId: device.id },
        entryGuid,
      );
      if (!auditEntry)
        return { success: false, message: "Audit record not found." };
      const entry = toBinHeight(auditEntry.after as Parameters<typeof toBinHeight>[0]);

      const values = {
        binNumber: entry.binNumber,
        height: entry.height,
        orgId,
        deviceId: device.id,
      };

      await tx
        .insert(binHeights)
        .values(values)
        .onConflictDoUpdate({
          target: [binHeights.deviceId, binHeights.binNumber],
          set: { ...values, isDeleted: false, updatedAt: new Date() },
        });

      await audit.record({
        entityType: "binHeight",
        entityId: device.id,
        action: CONFIG_AUDIT_ACTIONS.binHeight.reverted,
        before: { revertedEntryGuid: entryGuid },
        after: entry,
      });

      const rows = await tx.query.binHeights.findMany({
        where: (t, { eq, and }) =>
          and(eq(t.deviceId, device.id), eq(t.isDeleted, false)),
      });
      return {
        success: true,
        message: "Reverted bin height.",
        data: rows.map(toBinHeight),
      };
    });
    return c.json(result);
  },
);
