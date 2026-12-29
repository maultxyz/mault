import {
  clampSorterLedBrightness,
  computeBinCount,
  DEFAULT_CHANNEL_LAYOUT,
  DEVICE_NAME_MAX_LENGTH,
  maxModulesForLayout,
  type ChannelLayout,
} from "@magic-vault/shared";
import { and, eq, gt } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { binRoutes, bins, devices, moduleConfigs } from "../../db/schema";
import { getDeviceByGuid } from "../../lib/devices";
import { sorterMaxModules } from "../../lib/sorter-modules";
import {
  rejectWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import {
  loadDeviceFieldFlags,
  parseFoilLightingSettings,
  parseFoilLightingSettingsByGameKey,
  toDevice,
  withFlaggedDeviceFields,
} from "./shared";

export const editDeviceRoute = new Hono<AppEnv>().put(
  "/:guid",
  requireAuth,
  requireOrg,
  rejectWhileImpersonating,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const body = await c.req.json<{
      name?: string;
      hardwareId?: string | null;
      scanRegion?: {
        coverage: number;
        offsetX: number;
        offsetY: number;
      } | null;
      captureSettleDelayMs?: number | null;
      captureStillCardTimeoutMs?: number | null;
      matchesNeeded?: number | null;
      feederStopPulse?: number | null;
      checkBothOrientations?: boolean | null;
      flipCamera?: boolean;
      moduleCount?: number;
      channelLayout?: ChannelLayout;
      setupCompleted?: boolean;
      pipelinedFeed?: boolean;
      overlappingRoutes?: boolean;
      autoConnect?: boolean;
      testOnConnect?: boolean;
      ledBrightness?: number;
      foilLightingSettings?: unknown;
      foilLightingSettingsByGameKey?: unknown;
    }>();
    const deviceFieldFlags = await loadDeviceFieldFlags(c);
    const ledBrightness =
      deviceFieldFlags.isSorterLedsEnabled && Number.isFinite(body.ledBrightness)
        ? clampSorterLedBrightness(body.ledBrightness!)
        : null;
    const isChangingFoilLightingSettings =
      deviceFieldFlags.isFoilLightingCalibrationEnabled &&
      "foilLightingSettings" in body;
    const foilLightingSettings = isChangingFoilLightingSettings
      ? parseFoilLightingSettings(body.foilLightingSettings)
      : null;
    const isChangingFoilLightingSettingsByGameKey =
      deviceFieldFlags.isFoilLightingCalibrationByGameEnabled &&
      "foilLightingSettingsByGameKey" in body;
    const foilLightingSettingsByGameKey = isChangingFoilLightingSettingsByGameKey
      ? parseFoilLightingSettingsByGameKey(body.foilLightingSettingsByGameKey)
      : null;
    if (
      (isChangingFoilLightingSettings &&
        body.foilLightingSettings !== null &&
        !foilLightingSettings) ||
      (isChangingFoilLightingSettingsByGameKey && !foilLightingSettingsByGameKey)
    ) {
      return c.json(
        { success: false, message: "Invalid foil lighting settings." },
        400,
      );
    }
    if (
      "channelLayout" in body &&
      body.channelLayout !== DEFAULT_CHANNEL_LAYOUT
    ) {
      return c.json(
        { success: false, message: "Only the standard channel layout can be set." },
        400,
      );
    }
    if ("name" in body) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name || name.length > DEVICE_NAME_MAX_LENGTH) {
        return c.json(
          {
            success: false,
            message: `Name must be 1 to ${DEVICE_NAME_MAX_LENGTH} characters.`,
          },
          400,
        );
      }
      body.name = name;
    }
    if (body.setupCompleted === false && c.get("userRole") !== "admin") {
      return c.json({ success: false, message: "Forbidden." }, 403);
    }
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const device = await getDeviceByGuid(tx, orgId, guid);
      if (!device) return { success: false, message: "Device not found." };

      const channelLayout: ChannelLayout =
        "channelLayout" in body && body.channelLayout
          ? body.channelLayout
          : ((device.channelLayout as ChannelLayout | null) ??
            DEFAULT_CHANNEL_LAYOUT);

      const merged = {
        name: "name" in body && body.name ? body.name : device.name,
        hardwareId:
          "hardwareId" in body
            ? (body.hardwareId ?? null)
            : device.hardwareId,
        scanCoverage:
          "scanRegion" in body
            ? body.scanRegion
              ? Math.round(body.scanRegion.coverage * 100)
              : null
            : device.scanCoverage,
        scanOffsetX:
          "scanRegion" in body
            ? body.scanRegion
              ? Math.round(body.scanRegion.offsetX * 100)
              : null
            : device.scanOffsetX,
        scanOffsetY:
          "scanRegion" in body
            ? body.scanRegion
              ? Math.round(body.scanRegion.offsetY * 100)
              : null
            : device.scanOffsetY,
        captureSettleDelayMs:
          "captureSettleDelayMs" in body
            ? (body.captureSettleDelayMs ?? null)
            : device.captureSettleDelayMs,
        captureStillCardTimeoutMs:
          deviceFieldFlags.isCaptureStillCardTimeoutEnabled &&
          "captureStillCardTimeoutMs" in body
            ? Number.isFinite(body.captureStillCardTimeoutMs)
              ? Math.max(0, Math.round(body.captureStillCardTimeoutMs!))
              : null
            : device.captureStillCardTimeoutMs,
        matchesNeeded:
          "matchesNeeded" in body
            ? (body.matchesNeeded ?? null)
            : device.matchesNeeded,
        feederStopPulse:
          "feederStopPulse" in body
            ? (body.feederStopPulse ?? null)
            : device.feederStopPulse,
        checkBothOrientations:
          "checkBothOrientations" in body
            ? (body.checkBothOrientations ?? null)
            : device.checkBothOrientations,
        flipCamera:
          typeof body.flipCamera === "boolean"
            ? body.flipCamera
            : device.flipCamera,
        channelLayout,
        setupCompletedAt:
          "setupCompleted" in body
            ? body.setupCompleted
              ? (device.setupCompletedAt ?? new Date())
              : null
            : device.setupCompletedAt,
        pipelinedFeed:
          typeof body.pipelinedFeed === "boolean"
            ? body.pipelinedFeed
            : device.pipelinedFeed,
        overlappingRoutes:
          deviceFieldFlags.isOverlappingRoutesEnabled &&
          typeof body.overlappingRoutes === "boolean"
            ? body.overlappingRoutes
            : device.overlappingRoutes,
        autoConnect:
          typeof body.autoConnect === "boolean"
            ? body.autoConnect
            : device.autoConnect,
        testOnConnect:
          typeof body.testOnConnect === "boolean"
            ? body.testOnConnect
            : device.testOnConnect,
        ledBrightness: ledBrightness ?? device.ledBrightness,
        foilLightingSettings: isChangingFoilLightingSettings
          ? foilLightingSettings
          : device.foilLightingSettings,
        foilLightingSettingsByGameKey: isChangingFoilLightingSettingsByGameKey
          ? foilLightingSettingsByGameKey
          : device.foilLightingSettingsByGameKey,
        moduleCount:
          "moduleCount" in body && body.moduleCount != null
            ? Math.min(
                Math.max(Math.round(body.moduleCount), 1),
                maxModulesForLayout(channelLayout, sorterMaxModules()),
              )
            : Math.min(
                device.moduleCount,
                maxModulesForLayout(channelLayout, sorterMaxModules()),
              ),
      };

      const updatedAt = new Date();
      await tx
        .update(devices)
        .set({ ...merged, updatedAt })
        .where(eq(devices.id, device.id));

      const previousModuleCount = device.moduleCount;
      if (merged.moduleCount < previousModuleCount) {
        const newBinCount = computeBinCount(merged.moduleCount);
        await tx
          .update(bins)
          .set({ isDeleted: true })
          .where(
            and(
              eq(bins.orgId, orgId),
              gt(bins.binNumber, newBinCount),
              eq(bins.isDeleted, false),
            ),
          );
        await tx
          .update(binRoutes)
          .set({ isDeleted: true })
          .where(
            and(
              eq(binRoutes.deviceId, device.id),
              gt(binRoutes.binNumber, newBinCount),
            ),
          );
        await tx
          .update(moduleConfigs)
          .set({ isDeleted: true })
          .where(
            and(
              eq(moduleConfigs.deviceId, device.id),
              gt(moduleConfigs.moduleNumber, merged.moduleCount),
            ),
          );
      }

      return {
        success: true,
        message: "Saved device.",
        data: withFlaggedDeviceFields(
          toDevice({ ...device, ...merged, updatedAt }),
          deviceFieldFlags,
        ),
      };
    });
    return c.json(result);
  },
);
