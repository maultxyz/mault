import type { FeederCalibration } from "@magic-vault/shared";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { feederConfigs } from "../../db/schema";
import { findAuditEntry } from "../../lib/audit/audit-log";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { getDeviceByGuid } from "../../lib/devices";
import {
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { rowToCalibration } from "./shared";

export const revertFeederRoute = new Hono<AppEnv>().post(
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
        { orgId, entityType: "feederConfig", entityId: device.id },
        entryGuid,
      );
      if (!entry)
        return { success: false, message: "Audit record not found." };

      const calibration: FeederCalibration = rowToCalibration(entry.after as FeederCalibration);

      await tx
        .insert(feederConfigs)
        .values({ ...calibration, orgId, deviceId: device.id })
        .onConflictDoUpdate({
          target: [feederConfigs.deviceId],
          set: { ...calibration, updatedAt: new Date() },
        });

      await audit.record({
        entityType: "feederConfig",
        entityId: device.id,
        action: CONFIG_AUDIT_ACTIONS.feederConfig.reverted,
        before: { revertedEntryGuid: entryGuid },
        after: calibration,
      });
      return {
        success: true,
        message: "Reverted feeder config.",
        data: calibration,
      };
    });
    return c.json(result);
  },
);
