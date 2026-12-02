import { Hono } from "hono";
import { authQuery } from "../../db";
import { devices } from "../../db/schema";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { isSorterLedsEnabledFor, toDevice, withSorterLedFields } from "./shared";

export const createDeviceRoute = new Hono<AppEnv>().post(
  "/",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req
      .json<{ name?: string }>()
      .catch(() => ({ name: undefined }));
    const isSorterLedsEnabled = await isSorterLedsEnabledFor(c);
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const [inserted] = await tx
        .insert(devices)
        .values({ orgId, ...(body.name ? { name: body.name } : {}) })
        .returning();
      return {
        success: true,
        message: "Created device.",
        data: withSorterLedFields(toDevice(inserted), isSorterLedsEnabled),
      };
    });
    return c.json(result);
  },
);
