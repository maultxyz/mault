import type { NodeWebSocket } from "@hono/node-ws";
import {
  PI_LINK_LOCAL_CALIBRATION_CONTEXT_PATH,
  PI_SCAN_SESSION_PATH,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { createMiddleware } from "hono/factory";
import {
  PI_HOST_SCAN_RUNNING_CODE,
  PI_LINK_LOCAL_CALIBRATION_BODY_MAX_BYTES,
  PI_LINK_LOCAL_CALIBRATION_RATE_LIMIT_REQUESTS,
  PI_LINK_LOCAL_CALIBRATION_RATE_LIMIT_WINDOW_MS,
  PI_LINK_LOCAL_CALIBRATION_UNAVAILABLE_MESSAGE,
  PI_LINK_RATE_LIMIT_MAX_ENTRIES,
  PI_LINK_RATE_LIMITED_MESSAGE,
  PI_LINK_SCAN_RUNNING_MESSAGE,
} from "../../lib/constants/pi-hosts";
import { PI_SERIAL_PATH, PI_SORTER_PATH } from "../../lib/constants/pi-serial";
import type { PiLinkLocalCalibrationEnv } from "../../lib/interfaces/pi-hosts";
import { proxyPiCameraAction } from "../../lib/pi-camera-proxy";
import { isPiSorter } from "../../lib/pi-host";
import { claimSorterForLocalPage, isPiLinkScanActive } from "../../lib/pi-link-device/client";
import { requestClientAddress, requireLocalNetworkClient } from "../../lib/pi-link-device/local-client-guard";
import {
  forwardLocalCalibrationRequest,
  localCalibrationContext,
} from "../../lib/pi-link-device/local-calibration";
import { getPiScanSession } from "../../lib/pi-scan/session";
import { openPiSerialSocket } from "../../lib/pi-serial-bridge";
import { listPiSorters } from "../../lib/pi-serial-port";
import { piUpdateRunning } from "../../lib/pi-update";
import { createRateLimiter } from "../../lib/public-api/rate-limit";

const consumeLocalRateLimit = createRateLimiter({
  requests: PI_LINK_LOCAL_CALIBRATION_RATE_LIMIT_REQUESTS,
  windowMs: PI_LINK_LOCAL_CALIBRATION_RATE_LIMIT_WINDOW_MS,
  maxEntries: PI_LINK_RATE_LIMIT_MAX_ENTRIES,
});

const requireLocalCalibration = createMiddleware<PiLinkLocalCalibrationEnv>(async (c, next) => {
  if (!consumeLocalRateLimit(requestClientAddress(c) ?? "unknown").allowed)
    return c.json({ success: false, message: PI_LINK_RATE_LIMITED_MESSAGE }, 429);
  const context = await localCalibrationContext();
  if (!context) return c.json({ success: false, message: PI_LINK_LOCAL_CALIBRATION_UNAVAILABLE_MESSAGE }, 404);
  c.set("calibrationContext", context);
  await next();
});

function scanRunning(c: Context) {
  return c.json({ success: false, message: PI_LINK_SCAN_RUNNING_MESSAGE, code: PI_HOST_SCAN_RUNNING_CODE }, 409);
}

async function forward(c: Context, path: string): Promise<Response> {
  const method = c.req.method;
  if (method !== "GET" && isPiLinkScanActive()) return scanRunning(c);
  const length = Number(c.req.header("Content-Length") ?? 0);
  if (length > PI_LINK_LOCAL_CALIBRATION_BODY_MAX_BYTES) return c.json({ success: false }, 413);
  const body = method === "GET" ? undefined : await c.req.arrayBuffer();
  if (body && body.byteLength > PI_LINK_LOCAL_CALIBRATION_BODY_MAX_BYTES) return c.json({ success: false }, 413);
  return forwardLocalCalibrationRequest(method, path, body, c.req.raw.signal);
}

function devicesPath(c: Context): string {
  const pathname = new URL(c.req.url).pathname;
  return pathname.slice(pathname.indexOf("/devices"));
}

export function createPiLinkLocalCalibrationRouter(upgradeWebSocket: NodeWebSocket["upgradeWebSocket"]) {
  const openLocalSorter = upgradeWebSocket((c) => ({
    onOpen(_event, ws) {
      if (!ws.raw) return;
      claimSorterForLocalPage(ws.raw);
      openPiSerialSocket(ws.raw, isPiSorter() ? "gpio" : c.req.query("controllerId") ?? "usb");
    },
  }));
  const refuseSorterWhileBusy = createMiddleware(async (c, next) => {
    if (isPiLinkScanActive()) return scanRunning(c);
    if (await piUpdateRunning()) return c.text("A system update is running.", 409);
    await next();
  });

  const local = [requireLocalNetworkClient, requireLocalCalibration] as const;
  return new Hono<PiLinkLocalCalibrationEnv>()
    .get(PI_LINK_LOCAL_CALIBRATION_CONTEXT_PATH, ...local, (c) =>
      c.json({ success: true, data: c.get("calibrationContext") }),
    )
    .get("/billing", ...local, (c) => c.json({ success: true, data: c.get("calibrationContext").billing }))
    .get("/org-settings", ...local, (c) => forward(c, "/org-settings"))
    .get("/devices", ...local, (c) => forward(c, "/devices"))
    .all("/devices/*", ...local, (c) => forward(c, devicesPath(c)))
    .get(PI_SCAN_SESSION_PATH, ...local, (c) =>
      c.json({ success: true, data: getPiScanSession(c.get("calibrationContext").orgId) }),
    )
    .all("/pi-camera/:action", ...local, (c) => proxyPiCameraAction(c, isPiLinkScanActive))
    .get(`${PI_SERIAL_PATH}/devices`, ...local, async (c) => c.json({ devices: await listPiSorters() }))
    .get(PI_SERIAL_PATH, ...local, refuseSorterWhileBusy, openLocalSorter)
    .get(PI_SORTER_PATH, ...local, refuseSorterWhileBusy, openLocalSorter);
}
