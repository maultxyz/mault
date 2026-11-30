import type { SystemBenchmarkServerResponse } from "@magic-vault/shared";
import { Hono } from "hono";
import { isFeatureEnabled } from "../lib/feature-flags";
import { isPiHost } from "../lib/pi-host";
import { getActiveScanLockStats } from "../lib/scan-lock";
import { runServerSystemBenchmark } from "../lib/system-benchmark";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../middleware/auth";

export const systemBenchmarkRouter = new Hono<AppEnv>().post(
  "/",
  requireAuth,
  requireOrg,
  markRequestAsReadOnly,
  async (c) => {
    const isEnabled = isFeatureEnabled("systemBenchmark", {
      orgId: c.get("orgId"),
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    if (!isEnabled || !isPiHost()) {
      return c.json<SystemBenchmarkServerResponse>({ success: true, data: null });
    }
    if (getActiveScanLockStats().sessions > 0) {
      return c.json<SystemBenchmarkServerResponse>({
        success: true,
        data: null,
        isSkippedForActiveScan: true,
      });
    }
    return c.json<SystemBenchmarkServerResponse>({
      success: true,
      data: await runServerSystemBenchmark(),
    });
  },
);
