import { Hono } from "hono";
import { authQuery } from "../../db";
import { readDeviceIdentity } from "../../lib/devices";
import { readOrgSettingsResource } from "../../lib/org-resource-read-cache";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { buildRoutes } from "./shared";

export const getBinRoutesRoute = new Hono<AppEnv>().get(
  "/",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const result = await readOrgSettingsResource(orgId, `devices:bin-routes:${deviceGuid}`, () =>
      authQuery(c.get("jwtClaims"), async (tx) => {
        const device = await readDeviceIdentity(tx, orgId, deviceGuid);
        if (!device) return { success: false, message: "Device not found." };
        const rows = await tx.query.binRoutes.findMany({
          where: (t, { eq, and }) =>
            and(eq(t.deviceId, device.id), eq(t.isDeleted, false)),
        });
        return {
          success: true,
          message: "Loaded bin routes.",
          data: buildRoutes(device.moduleCount, rows),
        };
      }),
    );
    return c.json(result);
  },
);
