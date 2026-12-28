import {
  adminAppSettingsSchema,
  DATA_SECTION_KEYS,
  DEFAULT_APP_LIMITS,
  DEFAULT_DATA_SECTIONS,
  DEFAULT_SHARE_LINK_LENGTHS,
  DEFAULT_SHORT_LINK_DOMAIN_CHOICES,
  DEFAULT_SHOWS_MATCH_CONFIDENCE,
  DEFAULT_VISION_WORK_LOCATIONS,
  type AdminAppSettings,
  type AdminAppSettingsResponse,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { db } from "../../db";
import { refreshAppLimits, saveAppLimits } from "../../lib/app-limits";
import { isDataSectionBeingCleared, startClearingDataSection } from "../../lib/data-section-clearing";
import { getStoredDataSections, saveDataSections } from "../../lib/data-sections";
import { getStoredShowsMatchConfidence, saveShowsMatchConfidence } from "../../lib/match-confidence";
import {
  parseShareLinkLengths,
  refreshShareLinkLengths,
  saveShareLinkLengths,
} from "../../lib/share-link-lengths";
import { getShortLinkBaseUrls } from "../../lib/constants/urls";
import {
  configuredShortLinkBaseUrl,
  getShortLinkDomainDefaults,
  refreshShortLinkDomainDefaults,
  updateShortLinkDomainDefaults,
} from "../../lib/short-link-domains";
import { getStoredVisionWork, saveVisionWork } from "../../lib/vision-work";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";

async function loadAdminAppSettings(): Promise<AdminAppSettingsResponse> {
  const [shareLinkLengths, limits, shortLinkDomains] = await Promise.all([
    refreshShareLinkLengths(),
    refreshAppLimits(),
    refreshShortLinkDomainDefaults(),
  ]);
  return {
    settings: {
      shareLinkLengths,
      shortLinkDomains: {
        share: configuredShortLinkBaseUrl(shortLinkDomains.share),
        catalog: configuredShortLinkBaseUrl(shortLinkDomains.catalog),
        trade: configuredShortLinkBaseUrl(shortLinkDomains.trade),
      },
      limits,
      dataSections: getStoredDataSections(),
      visionWork: getStoredVisionWork(),
      showsMatchConfidence: getStoredShowsMatchConfidence(),
    },
    defaults: {
      shareLinkLengths: DEFAULT_SHARE_LINK_LENGTHS,
      shortLinkDomains: DEFAULT_SHORT_LINK_DOMAIN_CHOICES,
      limits: DEFAULT_APP_LIMITS,
      dataSections: DEFAULT_DATA_SECTIONS,
      visionWork: DEFAULT_VISION_WORK_LOCATIONS,
      showsMatchConfidence: DEFAULT_SHOWS_MATCH_CONFIDENCE,
    },
    shortLinkBaseUrls: getShortLinkBaseUrls(),
  };
}

function parseAdminAppSettings(input: unknown): AdminAppSettings | null {
  const parsed = adminAppSettingsSchema.safeParse(input);
  if (!parsed.success) return null;
  const shareLinkLengths = parseShareLinkLengths(parsed.data.shareLinkLengths);
  return shareLinkLengths
    ? {
        shareLinkLengths,
        shortLinkDomains: parsed.data.shortLinkDomains ?? getShortLinkDomainDefaults(),
        limits: parsed.data.limits,
        dataSections: parsed.data.dataSections,
        visionWork: parsed.data.visionWork,
        showsMatchConfidence: parsed.data.showsMatchConfidence ?? getStoredShowsMatchConfidence(),
      }
    : null;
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
      await updateShortLinkDomainDefaults(tx, settings.shortLinkDomains);
      await saveAppLimits(tx, settings.limits);
      await saveDataSections(tx, settings.dataSections);
      await saveVisionWork(tx, settings.visionWork);
      await saveShowsMatchConfidence(tx, settings.showsMatchConfidence);
    });
    return c.json({ success: true, data: await loadAdminAppSettings() });
  })
  .post(
    "/app-settings/data-sections/:key/clear",
    requireAuth,
    requireRole("admin"),
    async (c) => {
      const key = DATA_SECTION_KEYS.find((sectionKey) => sectionKey === c.req.param("key"));
      if (!key) return c.json({ success: false, message: "Unknown data section." }, 400);
      await refreshAppLimits();
      if (getStoredDataSections()[key]) {
        return c.json(
          { success: false, message: "Turn this section off and save before deleting its data." },
          400,
        );
      }
      if (!isDataSectionBeingCleared(key)) startClearingDataSection(key);
      return c.json({ success: true, data: { key } });
    },
  );
