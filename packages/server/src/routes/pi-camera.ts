import { Hono } from "hono";
import { proxyPiCameraAction } from "../lib/pi-camera-proxy";
import { isPiHost } from "../lib/pi-host";
import {
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../middleware/auth";

export const piCameraRouter = new Hono<AppEnv>()
  .use("*", async (c, next) => (isPiHost() ? next() : c.notFound()))
  .use("*", requireAuth, requireOrg, rejectWhileImpersonating)
  .all("/:action", (c) => proxyPiCameraAction(c, () => false));
