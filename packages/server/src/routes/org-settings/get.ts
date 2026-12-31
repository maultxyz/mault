import {
  canManageOrgSettings,
  toConditionMultipliers,
  toConditionScale,
  toCorrectionAutoCloseSeconds,
  toOrgPriceSource,
  type OrgSettings,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { orgSettings } from "../../db/schema";
import { ORG_SETTINGS_RESPONSE_FIELDS_FOR_OLD_APPS } from "../../lib/constants/org-settings-compatibility";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { acceptsCardmarketConditions } from "../../lib/condition-scale";
import { orgHasFeature } from "../../lib/plan-config";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { revalidateWithEtag } from "../../middleware/etag";

export const getOrgSettingsRoute = new Hono<AppEnv>().get(
  "/",
  requireAuth,
  requireOrg,
  revalidateWithEtag,
  async (c) => {
    const orgId = c.get("orgId");
    const isStaff = await isPlatformStaff(c.get("userId"));
    const isCorrectionConfirmationEnabled = isFeatureEnabled(
      "cardCorrectionConfirmation",
      { orgId, isStaff },
    );
    const isFoilLightingCheckEnabled = isFeatureEnabled("foilLightingDetection", {
      orgId,
      isStaff,
    });
    const isSorterLedControlsEnabled = isFeatureEnabled("sorterLedControls", {
      orgId,
      isStaff,
    });
    const isFullResolutionScanPhotosEnabled = isFeatureEnabled("fullResolutionScanPhotos", {
      orgId,
      isStaff,
    });
    const isScanImageWatermarkSettingEnabled = isFeatureEnabled("scanImageWatermarkSetting", {
      orgId,
      isStaff,
    });
    const isScanSecondAttemptEnabled = isFeatureEnabled("scanSecondAttempt", {
      orgId,
      isStaff,
    });
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const row = await tx.query.orgSettings.findFirst({
        where: eq(orgSettings.orgId, orgId),
      });
      const canSaveFullResolutionScanPhotos =
        isFullResolutionScanPhotosEnabled && (await orgHasFeature(tx, orgId, "fullResolutionScanPhotos"));

      return {
        success: true,
        message: "Loaded.",
        data: {
          ...ORG_SETTINGS_RESPONSE_FIELDS_FOR_OLD_APPS,
          primaryColor: row?.primaryColor ?? null,
          scannerLayout:
            (row?.scannerLayout as OrgSettings["scannerLayout"]) ?? "horizontal",
          discordNotifyOnScan: row?.discordNotifyOnScan ?? false,
          discordScanUseThreads: row?.discordScanUseThreads ?? true,
          sessionWrappedEnabled: row?.sessionWrappedEnabled ?? true,
          ocrEnabled: row?.ocrEnabled ?? false,
          highAccuracyScans: row?.highAccuracyScans ?? false,
          ...(isFoilLightingCheckEnabled && {
            foilLightingCheckEnabled: row?.foilLightingCheckEnabled ?? false,
          }),
          foilStarDetectionEnabled: row?.foilStarDetectionEnabled ?? false,
          ...(isSorterLedControlsEnabled && {
            scanLedsEnabled: row?.scanLedsEnabled ?? true,
          }),
          ...(canSaveFullResolutionScanPhotos && {
            saveFullResolutionScanPhotos: row?.saveFullResolutionScanPhotos ?? false,
          }),
          ...(isScanImageWatermarkSettingEnabled && {
            watermarkScanImageDownloads: row?.watermarkScanImageDownloads ?? true,
          }),
          correctionBinPrompt: row?.correctionBinPrompt ?? true,
          ...(isCorrectionConfirmationEnabled && {
            confirmCardCorrections: row?.confirmCardCorrections ?? true,
          }),
          pauseScanningOnDeploy: row?.pauseScanningOnDeploy ?? true,
          ...(isScanSecondAttemptEnabled && {
            pauseOnUnidentifiedScans: row?.pauseOnUnidentifiedScans ?? false,
            pauseOnAmbiguousScans: row?.pauseOnAmbiguousScans ?? false,
          }),
          leaderboardOptIn: row?.leaderboardOptIn ?? false,
          unmatchedCardsInGrid: row?.unmatchedCardsInGrid ?? false,
          correctionAutoCloseSeconds: toCorrectionAutoCloseSeconds(
            row?.correctionAutoCloseSeconds,
          ),
          priceSource: toOrgPriceSource(row?.priceSource),
          conditionMultipliers: toConditionMultipliers(
            row?.conditionMultipliers,
          ),
          ...(acceptsCardmarketConditions({ orgId, isStaff }) && {
            conditionScale: toConditionScale(row?.conditionScale),
          }),
          discordGuildId: row?.discordGuildId ?? null,
          canManageOrgSettings: canManageOrgSettings(c.get("orgRole")),
        } satisfies OrgSettings,
      };
    });
    return c.json(result);
  },
);
