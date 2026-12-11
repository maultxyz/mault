import {
  PI_CAMERA_ID_PATTERN,
  PI_HOST_CAMERA_HELPER_SEGMENT,
  PI_HOST_CAMERA_ID_PARAM,
  PI_LINK_CAMERA_HELPER_ACTIONS,
  PI_LINK_CAMERA_HELPER_WRITE_ACTIONS,
  type PiLinkCameraHelperAction,
  type PiLinkCameraHelperCommand,
} from "@magic-vault/shared";
import { Hono } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { authQuery } from "../../db";
import {
  PI_HOST_CAMERA_HELPER_RATE_LIMIT_REQUESTS,
  PI_HOST_CAMERA_HELPER_RATE_LIMIT_WINDOW_MS,
  PI_HOST_NOT_FOUND_MESSAGE,
  PI_HOST_SCAN_RUNNING_CODE,
  PI_HOST_UPDATE_REQUIRED_CODE,
  PI_HOST_UPDATE_REQUIRED_MESSAGE,
  PI_LINK_CAMERA_COMMAND_TIMEOUT_MS,
  PI_LINK_CAMERA_REQUEST_INVALID_MESSAGE,
  PI_LINK_OFFLINE_MESSAGE,
  PI_LINK_RATE_LIMIT_MAX_ENTRIES,
  PI_LINK_RATE_LIMITED_MESSAGE,
  PI_LINK_SCAN_RUNNING_MESSAGE,
} from "../../lib/constants/pi-hosts";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { findPiHostActiveScanUser } from "../../lib/pi-hosts";
import {
  linkedPiHasCapability,
  piHostScanStatus,
  sendPiLinkCommand,
} from "../../lib/pi-link-relay";
import { createRateLimiter } from "../../lib/public-api/rate-limit";
import {
  markRequestAsReadOnly,
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

const consumeCameraHelperRateLimit = createRateLimiter({
  requests: PI_HOST_CAMERA_HELPER_RATE_LIMIT_REQUESTS,
  windowMs: PI_HOST_CAMERA_HELPER_RATE_LIMIT_WINDOW_MS,
  maxEntries: PI_LINK_RATE_LIMIT_MAX_ENTRIES,
});

function isHelperAction(action: string): action is PiLinkCameraHelperAction {
  return (PI_LINK_CAMERA_HELPER_ACTIONS as readonly string[]).includes(action);
}

function isWriteAction(action: PiLinkCameraHelperAction): boolean {
  return (PI_LINK_CAMERA_HELPER_WRITE_ACTIONS as readonly string[]).includes(action);
}

export const piHostCameraHelperRouter = new Hono<AppEnv>().all(
  `/:guid${PI_HOST_CAMERA_HELPER_SEGMENT}/:action`,
  requireAuth,
  rejectWhileImpersonating,
  requireOrg,
  markRequestAsReadOnly,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const action = c.req.param("action");
    if (
      !isFeatureEnabled("linkedPiCameraCalibration", { orgId, isStaff: false }) ||
      !UUID_PATTERN.test(guid) ||
      !isHelperAction(action)
    )
      return c.json({ success: false, message: PI_HOST_NOT_FOUND_MESSAGE }, 404);
    const writes = isWriteAction(action);
    if (c.req.method !== (writes ? "POST" : "GET")) return c.text("Method not allowed", 405);
    const cameraId = c.req.query(PI_HOST_CAMERA_ID_PARAM);
    if (cameraId && !PI_CAMERA_ID_PATTERN.test(cameraId))
      return c.json({ success: false, message: PI_LINK_CAMERA_REQUEST_INVALID_MESSAGE }, 400);
    const host = await authQuery(c.get("jwtClaims"), (tx) => findPiHostActiveScanUser(tx, orgId, guid));
    if (!host) return c.json({ success: false, message: PI_HOST_NOT_FOUND_MESSAGE }, 404);
    const status = piHostScanStatus(guid);
    if (!status.connected) return c.json({ success: false, message: PI_LINK_OFFLINE_MESSAGE }, 503);
    if (!linkedPiHasCapability(guid, "cameraHelper"))
      return c.json(
        { success: false, message: PI_HOST_UPDATE_REQUIRED_MESSAGE, code: PI_HOST_UPDATE_REQUIRED_CODE },
        409,
      );
    if (writes && (status.state?.phase === "running" || status.state?.phase === "paused"))
      return c.json(
        { success: false, message: PI_LINK_SCAN_RUNNING_MESSAGE, code: PI_HOST_SCAN_RUNNING_CODE },
        409,
      );
    if (!consumeCameraHelperRateLimit(`${c.get("userId")}:${guid}`).allowed)
      return c.json({ success: false, message: PI_LINK_RATE_LIMITED_MESSAGE }, 429);
    const command: PiLinkCameraHelperCommand = {
      helperAction: action,
      ...(cameraId ? { cameraId } : {}),
      ...(writes ? { body: await c.req.json().catch(() => null) } : {}),
    };
    const result = await sendPiLinkCommand(
      guid,
      c.get("userId"),
      "camera",
      command,
      PI_LINK_CAMERA_COMMAND_TIMEOUT_MS,
    );
    const statusCode = result.status as ContentfulStatusCode;
    if (!result.body.success) return c.json(result.body, statusCode);
    return c.json(result.body.helper ?? {}, statusCode);
  },
);
