import { Hono } from "hono";
import { authQuery } from "../../db";
import { readDeviceIdentity } from "../../lib/devices";
import { readOrgSettingsResource } from "../../lib/org-resource-read-cache";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { buildConfigs } from "./shared";

export const getModuleConfigsRoute = new Hono<AppEnv>().get(
  "/",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const deviceGuid = c.req.param("guid") as string;
    const result = await readOrgSettingsResource(orgId, `devices:modules:${deviceGuid}`, () =>
      authQuery(c.get("jwtClaims"), async (tx) => {
        const device = await readDeviceIdentity(tx, orgId, deviceGuid);
        if (!device) return { success: false, message: "Device not found." };
        const rows = await tx.query.moduleConfigs.findMany({
          where: (t, { eq, and }) =>
            and(eq(t.deviceId, device.id), eq(t.isDeleted, false)),
        });
        return {
          success: true,
          message: "Loaded module configs.",
          data: buildConfigs(rows, device.moduleCount),
        };
      }),
    );
    return c.json(result);
  },
);
