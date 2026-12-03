import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import {
  SCAN_TIMING_BODY_MAX_BYTES,
  scanTimingRecordSchema,
  scanTimingSettingsSchema,
} from "@magic-vault/shared";
import {
  requireAuth,
  requireOrg,
  markRequestAsReadOnly,
  rejectWhileImpersonating,
  type AppEnv,
} from "../middleware/auth";
import { scanTimingStore } from "../lib/scan-timing-store";

export const scanTimingsRouter = new Hono<AppEnv>()
  .use("*", requireAuth, requireOrg, markRequestAsReadOnly)
  .use("*", bodyLimit({ maxSize: SCAN_TIMING_BODY_MAX_BYTES }))
  .get("/settings", (c) =>
    c.json({
      success: true,
      data: { enabled: scanTimingStore.enabled(c.get("orgId")) },
    }),
  )
  .get("/", (c) =>
    c.json({ success: true, data: scanTimingStore.state(c.get("orgId")) }),
  )
  .put("/", rejectWhileImpersonating, async (c) => {
    const result = scanTimingSettingsSchema.safeParse(await c.req.json());
    if (!result.success)
      return c.json(
        { success: false, message: "Invalid timing settings." },
        400,
      );
    return c.json({
      success: true,
      data: scanTimingStore.configure(c.get("orgId"), result.data.enabled),
    });
  })
  .post("/", rejectWhileImpersonating, async (c) => {
    const result = scanTimingRecordSchema.safeParse(await c.req.json());
    if (!result.success || result.data.source !== "browser")
      return c.json({ success: false, message: "Invalid timing record." }, 400);
    scanTimingStore.append(c.get("orgId"), result.data);
    return c.json({ success: true });
  })
  .delete("/", rejectWhileImpersonating, (c) =>
    c.json({ success: true, data: scanTimingStore.clear(c.get("orgId")) }),
  );
