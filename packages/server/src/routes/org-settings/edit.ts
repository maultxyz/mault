import {
  canManageOrgSettings,
  CARD_CONDITIONS,
  DEFAULT_CARD_CONDITION,
  DEFAULT_ORG_SETTINGS,
  isConditionMultiplier,
  isConditionScale,
  isOrgPriceSource,
  isPriceSourceReleased,
  ORG_SETTINGS_MANAGER_ONLY_KEYS,
  toConditionMultipliers,
  toConditionScale,
  toCorrectionAutoCloseSeconds,
  toOrgPriceSource,
  type OrgPricing,
  type PriceSource,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { forgetLeaderboardOptIns } from "../../lib/leaderboard";
import { refreshOrgCardSnapshotsForPricing } from "../../lib/org-card-value-summary";
import { forgetShopCatalogReadsForOrg } from "../../lib/shop-catalogs";
import { orgSettings } from "../../db/schema";
import { eq, sql } from "drizzle-orm";
import { ORG_SETTINGS_RESPONSE_FIELDS_FOR_OLD_APPS } from "../../lib/constants/org-settings-compatibility";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { clientKnownPriceSources, savedOrgPriceSource } from "../../lib/client-price-sources";
import { acceptsCardmarketConditions } from "../../lib/condition-scale";
import { orgHasFeature } from "../../lib/plan-config";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

export const editOrgSettingsRoute = new Hono<AppEnv>().put(
  "/",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req.json<{
      primaryColor?: string | null;
      scannerLayout?: string | null;
      discordNotifyOnScan?: boolean;
      discordScanUseThreads?: boolean;
      sessionWrappedEnabled?: boolean;
      ocrEnabled?: boolean;
      highAccuracyScans?: boolean;
      foilLightingCheckEnabled?: boolean;
      foilStarDetectionEnabled?: boolean;
      scanLedsEnabled?: boolean;
      saveFullResolutionScanPhotos?: boolean;
      watermarkScanImageDownloads?: boolean;
      correctionBinPrompt?: boolean;
      confirmCardCorrections?: boolean;
      pauseScanningOnDeploy?: boolean;
      pauseOnUnidentifiedScans?: boolean;
      pauseOnAmbiguousScans?: boolean;
      leaderboardOptIn?: boolean;
      unmatchedCardsInGrid?: boolean;
      correctionAutoCloseSeconds?: number | null;
      priceSource?: string;
      conditionMultipliers?: Record<string, unknown>;
      conditionScale?: unknown;
    }>();
    if (
      body.correctionAutoCloseSeconds != null &&
      toCorrectionAutoCloseSeconds(body.correctionAutoCloseSeconds) == null
    ) {
      return c.json(
        { success: false, message: "Invalid auto-close time." },
        400,
      );
    }
    if ("priceSource" in body && !isOrgPriceSource(body.priceSource)) {
      return c.json(
        { success: false, message: "Invalid price source." },
        400,
      );
    }
    if (
      "conditionMultipliers" in body &&
      CARD_CONDITIONS.some(
        (condition) =>
          condition !== DEFAULT_CARD_CONDITION &&
          !isConditionMultiplier(body.conditionMultipliers?.[condition]),
      )
    ) {
      return c.json(
        { success: false, message: "Invalid condition multipliers." },
        400,
      );
    }
    const isStaff = await isPlatformStaff(c.get("userId"));
    const isCardmarketConditionsEnabled = acceptsCardmarketConditions({ orgId, isStaff });
    if (isCardmarketConditionsEnabled && "conditionScale" in body && !isConditionScale(body.conditionScale)) {
      return c.json({ success: false, message: "Invalid condition scale." }, 400);
    }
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
    const isPriceSourceEnabled = (source: PriceSource) =>
      isPriceSourceReleased(source, (key) => isFeatureEnabled(key, { orgId, isStaff }));
    const pricingChange:{ savedPricing: OrgPricing | null } = { savedPricing: null };
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const existing = await tx.query.orgSettings.findFirst({
        where: eq(orgSettings.orgId, orgId),
      });
      const canSaveFullResolutionScanPhotos =
        isFullResolutionScanPhotosEnabled && (await orgHasFeature(tx, orgId, "fullResolutionScanPhotos"));

      const merged = {
        primaryColor:
          "primaryColor" in body
            ? (body.primaryColor ?? null)
            : (existing?.primaryColor ?? null),
        scannerLayout:
          "scannerLayout" in body
            ? (body.scannerLayout ?? null)
            : (existing?.scannerLayout ?? null),
        discordNotifyOnScan:
          "discordNotifyOnScan" in body
            ? (body.discordNotifyOnScan ?? false)
            : (existing?.discordNotifyOnScan ?? false),
        discordScanUseThreads:
          "discordScanUseThreads" in body
            ? (body.discordScanUseThreads ?? true)
            : (existing?.discordScanUseThreads ?? true),
        sessionWrappedEnabled:
          "sessionWrappedEnabled" in body
            ? (body.sessionWrappedEnabled ?? true)
            : (existing?.sessionWrappedEnabled ?? true),
        ocrEnabled:
          "ocrEnabled" in body
            ? (body.ocrEnabled ?? false)
            : (existing?.ocrEnabled ?? false),
        highAccuracyScans:
          "highAccuracyScans" in body
            ? (body.highAccuracyScans ?? false)
            : (existing?.highAccuracyScans ?? false),
        foilLightingCheckEnabled:
          isFoilLightingCheckEnabled && "foilLightingCheckEnabled" in body
            ? (body.foilLightingCheckEnabled ?? false)
            : (existing?.foilLightingCheckEnabled ?? false),
        foilStarDetectionEnabled:
          "foilStarDetectionEnabled" in body
            ? (body.foilStarDetectionEnabled ?? false)
            : (existing?.foilStarDetectionEnabled ?? false),
        scanLedsEnabled:
          isSorterLedControlsEnabled && "scanLedsEnabled" in body
            ? (body.scanLedsEnabled ?? true)
            : (existing?.scanLedsEnabled ?? true),
        saveFullResolutionScanPhotos:
          canSaveFullResolutionScanPhotos && "saveFullResolutionScanPhotos" in body
            ? (body.saveFullResolutionScanPhotos ?? false)
            : (existing?.saveFullResolutionScanPhotos ?? false),
        watermarkScanImageDownloads:
          isScanImageWatermarkSettingEnabled && "watermarkScanImageDownloads" in body
            ? (body.watermarkScanImageDownloads ?? true)
            : (existing?.watermarkScanImageDownloads ?? true),
        correctionBinPrompt:
          "correctionBinPrompt" in body
            ? (body.correctionBinPrompt ?? true)
            : (existing?.correctionBinPrompt ?? true),
        confirmCardCorrections:
          isCorrectionConfirmationEnabled && "confirmCardCorrections" in body
            ? (body.confirmCardCorrections ?? true)
            : (existing?.confirmCardCorrections ?? true),
        pauseScanningOnDeploy:
          "pauseScanningOnDeploy" in body
            ? (body.pauseScanningOnDeploy ?? true)
            : (existing?.pauseScanningOnDeploy ?? true),
        pauseOnUnidentifiedScans:
          isScanSecondAttemptEnabled && "pauseOnUnidentifiedScans" in body
            ? (body.pauseOnUnidentifiedScans ?? false)
            : (existing?.pauseOnUnidentifiedScans ?? false),
        pauseOnAmbiguousScans:
          isScanSecondAttemptEnabled && "pauseOnAmbiguousScans" in body
            ? (body.pauseOnAmbiguousScans ?? false)
            : (existing?.pauseOnAmbiguousScans ?? false),
        leaderboardOptIn:
          "leaderboardOptIn" in body
            ? (body.leaderboardOptIn ?? false)
            : (existing?.leaderboardOptIn ?? false),
        unmatchedCardsInGrid:
          "unmatchedCardsInGrid" in body
            ? (body.unmatchedCardsInGrid ?? false)
            : (existing?.unmatchedCardsInGrid ?? false),
        correctionAutoCloseSeconds: toCorrectionAutoCloseSeconds(
          "correctionAutoCloseSeconds" in body
            ? body.correctionAutoCloseSeconds
            : existing?.correctionAutoCloseSeconds,
        ),
        priceSource: savedOrgPriceSource({
          requestedSource: "priceSource" in body ? toOrgPriceSource(body.priceSource) : undefined,
          storedSource: toOrgPriceSource(existing?.priceSource),
          isReleased: isPriceSourceEnabled,
          knownSources: clientKnownPriceSources(c),
        }),
        conditionMultipliers: toConditionMultipliers(
          "conditionMultipliers" in body
            ? body.conditionMultipliers
            : existing?.conditionMultipliers,
        ),
        conditionScale: toConditionScale(
          isCardmarketConditionsEnabled && "conditionScale" in body ? body.conditionScale : existing?.conditionScale,
        ),
      };
      const current = {
        leaderboardOptIn: existing?.leaderboardOptIn ?? DEFAULT_ORG_SETTINGS.leaderboardOptIn,
        watermarkScanImageDownloads:
          existing?.watermarkScanImageDownloads ?? DEFAULT_ORG_SETTINGS.watermarkScanImageDownloads,
        discordNotifyOnScan:
          existing?.discordNotifyOnScan ?? DEFAULT_ORG_SETTINGS.discordNotifyOnScan,
        discordScanUseThreads:
          existing?.discordScanUseThreads ?? DEFAULT_ORG_SETTINGS.discordScanUseThreads,
        priceSource: toOrgPriceSource(existing?.priceSource),
        conditionMultipliers: toConditionMultipliers(existing?.conditionMultipliers),
        conditionScale: toConditionScale(existing?.conditionScale),
      };
      const changesManagerOnlySetting = ORG_SETTINGS_MANAGER_ONLY_KEYS.some(
        (key) => JSON.stringify(merged[key]) !== JSON.stringify(current[key]),
      );
      if (changesManagerOnlySetting && !canManageOrgSettings(c.get("orgRole"))) {
        return {
          success: false,
          message:
            "Only organization owners and admins can change pricing, the leaderboard listing and Discord scan posts.",
        };
      }

      const savedPricing: OrgPricing = {
        source: merged.priceSource,
        conditionMultipliers: merged.conditionMultipliers,
      };
      const currentPricing: OrgPricing = {
        source: current.priceSource,
        conditionMultipliers: current.conditionMultipliers,
      };
      if (JSON.stringify(savedPricing) !== JSON.stringify(currentPricing)) {
        pricingChange.savedPricing = savedPricing;
      }
      const pricingRulesNeedReprice = pricingChange.savedPricing
        ? {
            sellConfig: sql`jsonb_set(COALESCE(${orgSettings.sellConfig}, '{}'::jsonb), '{rulesUpdatedAt}', to_jsonb(${new Date().toISOString()}::text))`,
          }
        : {};

      await tx
        .insert(orgSettings)
        .values({ orgId, ...merged })
        .onConflictDoUpdate({
          target: [orgSettings.orgId],
          set: { ...merged, ...pricingRulesNeedReprice, updatedAt: new Date() },
        });

      return {
        success: true,
        message: "Saved.",
        data: {
          ...ORG_SETTINGS_RESPONSE_FIELDS_FOR_OLD_APPS,
          primaryColor: merged.primaryColor,
          scannerLayout:
            (merged.scannerLayout as "horizontal" | "vertical") ??
            "horizontal",
          discordNotifyOnScan: merged.discordNotifyOnScan,
          discordScanUseThreads: merged.discordScanUseThreads,
          sessionWrappedEnabled: merged.sessionWrappedEnabled,
          ocrEnabled: merged.ocrEnabled,
          highAccuracyScans: merged.highAccuracyScans,
          ...(isFoilLightingCheckEnabled && {
            foilLightingCheckEnabled: merged.foilLightingCheckEnabled,
          }),
          foilStarDetectionEnabled: merged.foilStarDetectionEnabled,
          ...(isSorterLedControlsEnabled && {
            scanLedsEnabled: merged.scanLedsEnabled,
          }),
          ...(canSaveFullResolutionScanPhotos && {
            saveFullResolutionScanPhotos: merged.saveFullResolutionScanPhotos,
          }),
          ...(isScanImageWatermarkSettingEnabled && {
            watermarkScanImageDownloads: merged.watermarkScanImageDownloads,
          }),
          correctionBinPrompt: merged.correctionBinPrompt,
          ...(isCorrectionConfirmationEnabled && {
            confirmCardCorrections: merged.confirmCardCorrections,
          }),
          pauseScanningOnDeploy: merged.pauseScanningOnDeploy,
          ...(isScanSecondAttemptEnabled && {
            pauseOnUnidentifiedScans: merged.pauseOnUnidentifiedScans,
            pauseOnAmbiguousScans: merged.pauseOnAmbiguousScans,
          }),
          leaderboardOptIn: merged.leaderboardOptIn,
          unmatchedCardsInGrid: merged.unmatchedCardsInGrid,
          correctionAutoCloseSeconds: merged.correctionAutoCloseSeconds,
          priceSource: merged.priceSource,
          conditionMultipliers: merged.conditionMultipliers,
          ...(isCardmarketConditionsEnabled && { conditionScale: merged.conditionScale }),
          discordGuildId: existing?.discordGuildId ?? null,
          canManageOrgSettings: canManageOrgSettings(c.get("orgRole")),
        },
      };
    });
    if ("leaderboardOptIn" in body) forgetLeaderboardOptIns();
    forgetShopCatalogReadsForOrg(orgId);
    if (result.success && pricingChange.savedPricing) {
      void refreshOrgCardSnapshotsForPricing(c.get("jwtClaims"), orgId, pricingChange.savedPricing).catch(
        (error: unknown) => console.error("[org-settings] card snapshot refresh after pricing change:", error),
      );
    }
    return c.json(result);
  },
);
