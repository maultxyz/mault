import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { moduleConfigs } from "../../db/schema";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { pickCalibrationValues } from "../../lib/calibration-input";
import {
  CALIBRATION_INPUT_INVALID_MESSAGE,
  SERVO_CALIBRATION_INPUT_KEYS,
} from "../../lib/constants/calibration-input";
import { getDeviceByGuid } from "../../lib/devices";
import {
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { buildConfigs, toModuleConfig } from "./shared";

export const editModuleConfigRoute = new Hono<AppEnv>().put(
  "/:moduleNumber",
  requireAuth,
  requireOrg,
  rejectWhileImpersonating,
  async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const moduleNumber = parseInt(c.req.param("moduleNumber"));
    const calibration = pickCalibrationValues(
      await c.req.json().catch(() => null),
      SERVO_CALIBRATION_INPUT_KEYS,
    );
    if (!calibration || !Number.isInteger(moduleNumber)) {
      return c.json({ success: false, message: CALIBRATION_INPUT_INVALID_MESSAGE }, 400);
    }
    const result = await auditedQuery(c, async (tx, audit) => {
      const device = await getDeviceByGuid(tx, orgId, deviceGuid);
      if (!device) return { success: false, message: "Device not found." };

      await tx
        .insert(moduleConfigs)
        .values({ moduleNumber, ...calibration, orgId, deviceId: device.id })
        .onConflictDoUpdate({
          target: [moduleConfigs.deviceId, moduleConfigs.moduleNumber],
          set: { ...calibration, isDeleted: false, updatedAt: new Date() },
        });

      const rows = await tx.query.moduleConfigs.findMany({
        where: (t, { eq, and }) =>
          and(eq(t.deviceId, device.id), eq(t.isDeleted, false)),
      });
      const savedRow = rows.find((row) => row.moduleNumber === moduleNumber);
      if (savedRow) {
        await audit.record({
          entityType: "moduleConfig",
          entityId: device.id,
          action: CONFIG_AUDIT_ACTIONS.moduleConfig.updated,
          after: toModuleConfig(savedRow),
        });
      }
      return {
        success: true,
        message: "Saved module config.",
        data: buildConfigs(rows, device.moduleCount),
      };
    });
    return c.json(result);
  },
);
