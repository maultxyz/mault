import type { PiLinkLocalStatusResponse } from "@magic-vault/shared";
import { Hono } from "hono";
import { PI_LINK_LOCAL_FORBIDDEN_MESSAGE } from "../../lib/constants/pi-hosts";
import { piLinkAppUrl, piLinkLocalStatus } from "../../lib/pi-link-device/client";
import { localCalibrationContext } from "../../lib/pi-link-device/local-calibration";
import { requestClientAddress } from "../../lib/pi-link-device/local-client-guard";
import { isLocalNetworkAddress } from "../../lib/pi-link-device/local-network";
import { isPiHost } from "../../lib/pi-host";

export const piLinkLocalRouter = new Hono().get("/", async (c) => {
  if (!isPiHost()) return c.notFound();
  if (!isLocalNetworkAddress(requestClientAddress(c))) {
    return c.json({ success: false, message: PI_LINK_LOCAL_FORBIDDEN_MESSAGE }, 403);
  }
  const status = piLinkLocalStatus();
  const data: PiLinkLocalStatusResponse =
    status.state === "linked"
      ? { ...status, calibrationAvailable: !!(await localCalibrationContext()), appUrl: piLinkAppUrl() }
      : { ...status, appUrl: piLinkAppUrl() };
  return c.json({ success: true, data });
});
