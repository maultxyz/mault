import {
  DEFAULT_FEEDER_CALIBRATION,
  type FeederCalibration,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { readDeviceIdentity } from "../../lib/devices";
import { readOrgSettingsResource } from "../../lib/org-resource-read-cache";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { rowToCalibration } from "./shared";

export const getFeederRoute = new Hono<AppEnv>().get(
  "/",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const result = await readOrgSettingsResource(orgId, `devices:feeder:${deviceGuid}`, () =>
      authQuery(c.get("jwtClaims"), async (tx) => {
        const device = await readDeviceIdentity(tx, orgId, deviceGuid);
        if (!device) return { success: false, message: "Device not found." };
        const row = await tx.query.feederConfigs.findFirst({
          where: (t, { eq }) => eq(t.deviceId, device.id),
        });
        const calibration: FeederCalibration = row
          ? rowToCalibration(row)
          : { ...DEFAULT_FEEDER_CALIBRATION };
        return {
          success: true,
          message: "Loaded feeder config.",
          data: calibration,
        };
      }),
    );
    return c.json(result);
  },
);
