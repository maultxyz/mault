import { Hono } from "hono";
import { authQuery } from "../../db";
import { resolveDeviceByHardwareId } from "../../lib/devices";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { loadDeviceFieldFlags, toDevice, withFlaggedDeviceFields } from "./shared";
import { HARDWARE_ID_PATTERN } from "../../lib/constants/validation";

export const resolveDeviceRoute = new Hono<AppEnv>().post(
  "/resolve",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req
      .json<{ hardwareId?: string }>()
      .catch(() => ({ hardwareId: undefined }));
    const hardwareId = body.hardwareId?.trim().toUpperCase();
    if (!hardwareId || !HARDWARE_ID_PATTERN.test(hardwareId)) {
      return c.json({ success: false, message: "Invalid hardware id." }, 400);
    }
    const deviceFieldFlags = await loadDeviceFieldFlags(c);
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const device = await resolveDeviceByHardwareId(tx, orgId, hardwareId);
      return {
        success: true,
        message: "Resolved device.",
        data: withFlaggedDeviceFields(toDevice(device), deviceFieldFlags),
      };
    });
    return c.json(result);
  },
);
