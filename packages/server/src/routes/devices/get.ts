import { Hono } from "hono";
import { authQuery } from "../../db";
import { getDeviceByGuid } from "../../lib/devices";
import { readOrgResource } from "../../lib/org-resource-read-cache";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { isSorterLedsEnabledFor, toDevice, withSorterLedFields } from "./shared";

export const getDeviceRoute = new Hono<AppEnv>().get(
  "/:guid",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await readOrgResource(orgId, `devices:get:${guid}`, () =>
      authQuery(c.get("jwtClaims"), async (tx) => {
        const device = await getDeviceByGuid(tx, orgId, guid);
        if (!device) return { success: false, message: "Device not found." };
        return {
          success: true,
          message: "Loaded device.",
          data: toDevice(device),
        };
      }),
    );
    const isSorterLedsEnabled = await isSorterLedsEnabledFor(c);
    return c.json(
      "data" in result
        ? { ...result, data: withSorterLedFields(result.data, isSorterLedsEnabled) }
        : result,
    );
  },
);
