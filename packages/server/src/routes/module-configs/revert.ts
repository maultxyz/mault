import type { ModuleConfig, ServoCalibration } from "@magic-vault/shared";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { moduleConfigs } from "../../db/schema";
import { findAuditEntry } from "../../lib/audit/audit-log";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { getDeviceByGuid } from "../../lib/devices";
import {
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { buildConfigs } from "./shared";

export const revertModuleConfigRoute = new Hono<AppEnv>().post(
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
      const entry = await findAuditEntry(
        tx,
        { orgId, entityType: "moduleConfig", entityId: device.id },
        entryGuid,
      );
      if (!entry)
        return { success: false, message: "Audit record not found." };

      const revertedConfig = entry.after as ModuleConfig;
      const calibration: ServoCalibration = revertedConfig.calibration;

      await tx
        .insert(moduleConfigs)
        .values({
          moduleNumber: revertedConfig.moduleNumber,
          ...calibration,
          orgId,
          deviceId: device.id,
        })
        .onConflictDoUpdate({
          target: [moduleConfigs.deviceId, moduleConfigs.moduleNumber],
          set: { ...calibration, isDeleted: false, updatedAt: new Date() },
        });

      await audit.record({
        entityType: "moduleConfig",
        entityId: device.id,
        action: CONFIG_AUDIT_ACTIONS.moduleConfig.reverted,
        before: { revertedEntryGuid: entryGuid },
        after: revertedConfig,
      });

      const rows = await tx.query.moduleConfigs.findMany({
        where: (t, { eq, and }) =>
          and(eq(t.deviceId, device.id), eq(t.isDeleted, false)),
      });
      return {
        success: true,
        message: "Reverted module config.",
        data: buildConfigs(rows, device.moduleCount),
      };
    });
    return c.json(result);
  },
);
