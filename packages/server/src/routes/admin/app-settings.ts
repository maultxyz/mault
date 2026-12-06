import {
  adminAppSettingsSchema,
  DEFAULT_APP_LIMITS,
  DEFAULT_SHARE_LINK_LENGTHS,
  type AdminAppSettings,
  type AdminAppSettingsResponse,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { db } from "../../db";
import { refreshAppLimits, saveAppLimits } from "../../lib/app-limits";
import {
  parseShareLinkLengths,
  refreshShareLinkLengths,
  saveShareLinkLengths,
} from "../../lib/share-link-lengths";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";

async function loadAdminAppSettings(): Promise<AdminAppSettingsResponse> {
  const [shareLinkLengths, limits] = await Promise.all([
    refreshShareLinkLengths(),
    refreshAppLimits(),
  ]);
  return {
    settings: { shareLinkLengths, limits },
    defaults: { shareLinkLengths: DEFAULT_SHARE_LINK_LENGTHS, limits: DEFAULT_APP_LIMITS },
  };
}

function parseAdminAppSettings(input: unknown): AdminAppSettings | null {
  const parsed = adminAppSettingsSchema.safeParse(input);
  if (!parsed.success) return null;
  const shareLinkLengths = parseShareLinkLengths(parsed.data.shareLinkLengths);
  return shareLinkLengths ? { shareLinkLengths, limits: parsed.data.limits } : null;
}

export const appSettingsRoute = new Hono<AppEnv>()
  .get("/app-settings", requireAuth, requireRole("admin"), async (c) => {
    return c.json({ success: true, data: await loadAdminAppSettings() });
  })
  .put("/app-settings", requireAuth, requireRole("admin"), async (c) => {
    const settings = parseAdminAppSettings(await c.req.json().catch(() => null));
    if (!settings) {
      return c.json({ success: false, message: "Invalid app settings." }, 400);
    }
    await db.transaction(async (tx) => {
      await saveShareLinkLengths(tx, settings.shareLinkLengths);
      await saveAppLimits(tx, settings.limits);
    });
    return c.json({ success: true, data: await loadAdminAppSettings() });
  });
