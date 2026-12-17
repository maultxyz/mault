import { pushDeviceRegistrationSchema, pushDeviceTokenSchema } from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import {
  PUSH_DEVICE_IMPERSONATING_MESSAGE,
  PUSH_DEVICE_INVALID_MESSAGE,
  PUSH_NOTIFICATIONS_UNAVAILABLE_MESSAGE,
} from "../../lib/constants/push-notifications";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  loadPushDeviceSettings,
  registerPushDevice,
  unregisterPushDevice,
} from "../../lib/push-notifications/devices";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

async function arePushNotificationsEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("pushNotifications", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export const mePushDevicesRoute = new Hono<AppEnv>()
  .post("/push-devices", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    if (!(await arePushNotificationsEnabled(c))) {
      return c.json({ success: false, message: PUSH_NOTIFICATIONS_UNAVAILABLE_MESSAGE }, 404);
    }
    if (c.get("impersonatedBy")) {
      return c.json({ success: false, message: PUSH_DEVICE_IMPERSONATING_MESSAGE }, 400);
    }
    const parsed = pushDeviceRegistrationSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ success: false, message: PUSH_DEVICE_INVALID_MESSAGE }, 400);
    }
    const data = await registerPushDevice(c.get("jwtClaims"), c.get("userId"), parsed.data);
    return c.json({ success: true, data });
  })
  .post("/push-devices/current", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    if (!(await arePushNotificationsEnabled(c))) {
      return c.json({ success: false, message: PUSH_NOTIFICATIONS_UNAVAILABLE_MESSAGE }, 404);
    }
    const parsed = pushDeviceTokenSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ success: false, message: PUSH_DEVICE_INVALID_MESSAGE }, 400);
    }
    const data = await loadPushDeviceSettings(c.get("jwtClaims"), c.get("userId"), parsed.data.token);
    return c.json({ success: true, data });
  })
  .post("/push-devices/unregister", requireAuth, async (c) => {
    const parsed = pushDeviceTokenSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ success: false, message: PUSH_DEVICE_INVALID_MESSAGE }, 400);
    }
    await unregisterPushDevice(c.get("jwtClaims"), c.get("userId"), parsed.data.token);
    return c.json({ success: true, data: null });
  });
