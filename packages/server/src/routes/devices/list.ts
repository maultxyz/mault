import { Hono } from "hono";
import { authQuery } from "../../db";
import { listOrgDevices } from "../../lib/devices";
import { readOrgResource } from "../../lib/org-resource-read-cache";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { isSorterLedsEnabledFor, toDevice, withSorterLedFields } from "./shared";

export const listDevicesRoute = new Hono<AppEnv>().get(
  "/",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const result = await readOrgResource(orgId, "devices:list", () =>
      authQuery(c.get("jwtClaims"), async (tx) => {
        const rows = await listOrgDevices(tx, orgId);
        return {
          success: true,
          message: "Loaded devices.",
          data: rows.map(toDevice),
        };
      }),
    );
    const isSorterLedsEnabled = await isSorterLedsEnabledFor(c);
    return c.json({
      ...result,
      data: result.data.map((device) => withSorterLedFields(device, isSorterLedsEnabled)),
    });
  },
);
