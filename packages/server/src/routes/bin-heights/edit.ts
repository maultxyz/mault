import { isValidBinHeight, type BinHeight } from "@magic-vault/shared";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { binHeights } from "../../db/schema";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { getDeviceByGuid } from "../../lib/devices";
import {
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { toBinHeight } from "./shared";

export const editBinHeightRoute = new Hono<AppEnv>().put(
  "/:binNumber",
  requireAuth,
  requireOrg,
  rejectWhileImpersonating,
  async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const binNumber = parseInt(c.req.param("binNumber"));
    const { height } = await c.req.json<BinHeight>();
    if (!Number.isInteger(binNumber) || !isValidBinHeight(height)) {
      return c.json({ success: false, message: "Invalid bin height." }, 400);
    }
    const result = await auditedQuery(c, async (tx, audit) => {
      const device = await getDeviceByGuid(tx, orgId, deviceGuid);
      if (!device) return { success: false, message: "Device not found." };
      const values = {
        binNumber,
        height,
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
        action: CONFIG_AUDIT_ACTIONS.binHeight.updated,
        after: toBinHeight(values),
      });

      const rows = await tx.query.binHeights.findMany({
        where: (t, { eq, and }) =>
          and(eq(t.deviceId, device.id), eq(t.isDeleted, false)),
      });
      return {
        success: true,
        message: "Saved bin height.",
        data: rows.map(toBinHeight),
      };
    });
    return c.json(result);
  },
);
