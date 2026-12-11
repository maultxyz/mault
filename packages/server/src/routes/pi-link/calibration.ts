import type { BillingStatus, PiLinkLocalCalibrationContext } from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { authProvider } from "../../auth";
import {
  PI_HOST_SCAN_RUNNING_CODE,
  PI_LINK_CALIBRATION_NO_SORTER_MESSAGE,
  PI_LINK_CALIBRATION_PAIRER_LEFT_MESSAGE,
  PI_LINK_CALIBRATION_RATE_LIMIT_WINDOW_MS,
  PI_LINK_CALIBRATION_READ_RATE_LIMIT_REQUESTS,
  PI_LINK_CALIBRATION_WRITE_RATE_LIMIT_REQUESTS,
  PI_LINK_RATE_LIMIT_MAX_ENTRIES,
  PI_LINK_RATE_LIMITED_MESSAGE,
  PI_LINK_SCAN_RUNNING_MESSAGE,
  PI_SORTER_BRIDGE_OTHER_SORTER_MESSAGE,
  PI_SORTER_HARDWARE_ID_PATTERN,
} from "../../lib/constants/pi-hosts";
import { isFeatureEnabled } from "../../lib/feature-flags";
import type { PiCalibrationRouteRequest, PiLinkEnv } from "../../lib/interfaces/pi-hosts";
import { bindPiHostSorter, findPiHostSorterDeviceGuid } from "../../lib/pi-hosts";
import { piLinkCalibrationDeviceEdit, piLinkCalibrationDeviceRoute } from "../../lib/pi-link-calibration";
import { piHostScanStatus } from "../../lib/pi-link-relay";
import { createRateLimiter } from "../../lib/public-api/rate-limit";
import { requestAsPiCalibrationActor } from "../../lib/scan-actor-routes";

const consumeReadRateLimit = createRateLimiter({
  requests: PI_LINK_CALIBRATION_READ_RATE_LIMIT_REQUESTS,
  windowMs: PI_LINK_CALIBRATION_RATE_LIMIT_WINDOW_MS,
  maxEntries: PI_LINK_RATE_LIMIT_MAX_ENTRIES,
});
const consumeWriteRateLimit = createRateLimiter({
  requests: PI_LINK_CALIBRATION_WRITE_RATE_LIMIT_REQUESTS,
  windowMs: PI_LINK_CALIBRATION_RATE_LIMIT_WINDOW_MS,
  maxEntries: PI_LINK_RATE_LIMIT_MAX_ENTRIES,
});

function notFound(c: Context<PiLinkEnv>) {
  return c.json({ success: false, message: "Not found." }, 404);
}

async function forward(c: Context<PiLinkEnv>, request: Omit<PiCalibrationRouteRequest, "host" | "signal">) {
  const response = await requestAsPiCalibrationActor({
    ...request,
    host: c.get("piHost"),
    signal: c.req.raw.signal,
  });
  if (response.status === 403)
    return c.json({ success: false, message: PI_LINK_CALIBRATION_PAIRER_LEFT_MESSAGE }, 409);
  return response;
}

function isScanning(c: Context<PiLinkEnv>): boolean {
  const host = c.get("piHost");
  const phase = piHostScanStatus(host.hostGuid).state?.phase;
  return !!host.activeScanUserId || phase === "running" || phase === "paused";
}

async function boundDeviceGuid(c: Context<PiLinkEnv>): Promise<string | null> {
  const host = c.get("piHost");
  return host.sorterHardwareId ? findPiHostSorterDeviceGuid(host.orgId, host.sorterHardwareId) : null;
}

async function calibrationBilling(c: Context<PiLinkEnv>): Promise<BillingStatus | null> {
  const response = await forward(c, { router: "billing", method: "GET", path: "/" });
  if (!response.ok) return null;
  const body = (await response.json()) as { success?: boolean; data?: BillingStatus };
  return body.success && body.data ? body.data : null;
}

export const piLinkCalibrationRouter = new Hono<PiLinkEnv>()
  .use("*", async (c, next) => {
    const host = c.get("piHost");
    if (!isFeatureEnabled("linkedPiLocalCalibration", { orgId: host.orgId, isStaff: false })) return notFound(c);
    await next();
  })
  .get("/context", async (c) => {
    if (!consumeReadRateLimit(c.get("piHost").hostGuid).allowed)
      return c.json({ success: false, message: PI_LINK_RATE_LIMITED_MESSAGE }, 429);
    const host = c.get("piHost");
    const billing = await calibrationBilling(c);
    if (!billing) return c.json({ success: false, message: PI_LINK_CALIBRATION_PAIRER_LEFT_MESSAGE }, 409);
    const data: PiLinkLocalCalibrationContext = {
      orgId: host.orgId,
      orgName: await authProvider.getOrganisationName(host.orgId),
      hostName: host.name,
      deviceGuid: await boundDeviceGuid(c),
      billing,
    };
    return c.json({ success: true, data });
  })
  .get("/billing", (c) => forward(c, { router: "billing", method: "GET", path: "/" }))
  .get("/org-settings", (c) => forward(c, { router: "orgSettings", method: "GET", path: "/" }))
  .get("/devices", async (c) => {
    const guid = await boundDeviceGuid(c);
    const response = await forward(c, { router: "devices", method: "GET", path: "/" });
    if (!response.ok) return response;
    const body = (await response.json()) as { data?: { guid?: string }[] };
    return c.json({ ...body, data: (body.data ?? []).filter((device) => device.guid === guid) });
  })
  .post("/devices/resolve", async (c) => {
    const host = c.get("piHost");
    if (!consumeWriteRateLimit(host.hostGuid).allowed)
      return c.json({ success: false, message: PI_LINK_RATE_LIMITED_MESSAGE }, 429);
    const body = (await c.req.json().catch(() => null)) as { hardwareId?: unknown } | null;
    const hardwareId = typeof body?.hardwareId === "string" ? body.hardwareId.trim().toUpperCase() : "";
    if (!PI_SORTER_HARDWARE_ID_PATTERN.test(hardwareId))
      return c.json({ success: false, message: "Invalid sorter id." }, 400);
    if (!(await bindPiHostSorter(host.id, hardwareId)))
      return c.json({ success: false, message: PI_SORTER_BRIDGE_OTHER_SORTER_MESSAGE }, 409);
    return forward(c, {
      router: "devices",
      method: "POST",
      path: "/resolve",
      body: JSON.stringify({ hardwareId }),
    });
  })
  .all("/devices/*", async (c) => {
    const host = c.get("piHost");
    const method = c.req.method;
    const url = new URL(c.req.url);
    const devicesAt = url.pathname.lastIndexOf("/devices/");
    const path = devicesAt >= 0 ? url.pathname.slice(devicesAt + "/devices".length) : "";
    const guid = await boundDeviceGuid(c);
    if (!guid) return c.json({ success: false, message: PI_LINK_CALIBRATION_NO_SORTER_MESSAGE }, 409);
    const route = piLinkCalibrationDeviceRoute(method, path, guid);
    if (!route) return notFound(c);
    const consume = route.writes ? consumeWriteRateLimit : consumeReadRateLimit;
    if (!consume(host.hostGuid).allowed)
      return c.json({ success: false, message: PI_LINK_RATE_LIMITED_MESSAGE }, 429);
    if (route.writes && isScanning(c))
      return c.json(
        { success: false, message: PI_LINK_SCAN_RUNNING_MESSAGE, code: PI_HOST_SCAN_RUNNING_CODE },
        409,
      );
    const isDeviceEdit = method === "PUT" && path === `/${guid}`;
    const body =
      method === "GET"
        ? undefined
        : isDeviceEdit
          ? JSON.stringify(piLinkCalibrationDeviceEdit(await c.req.json().catch(() => null)))
          : await c.req.arrayBuffer();
    return forward(c, { router: "devices", method, path, body });
  });
