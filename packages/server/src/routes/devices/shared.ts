import {
  DEFAULT_CAPTURE_SETTLE_DELAY_MS,
  DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS,
  DEFAULT_CHECK_BOTH_ORIENTATIONS,
  DEFAULT_MATCHES_NEEDED,
  SORTER_LED_DEFAULT_BRIGHTNESS,
  foilLightingDetectionSettingsSchema,
  type FoilLightingDetectionSettings,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { isFeatureEnabled } from "../../lib/feature-flags";
import type { DeviceFieldFlags } from "../../lib/interfaces/devices";
import { isPlatformStaff, type AppEnv } from "../../middleware/auth";
import { toScanRegion } from "../org-settings/shared";

export async function isSorterLedsEnabledFor(c: Context<AppEnv>) {
  return isFeatureEnabled("sorterLeds", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export async function loadDeviceFieldFlags(
  c: Context<AppEnv>,
): Promise<DeviceFieldFlags> {
  const audience = {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  };
  return {
    isSorterLedsEnabled: isFeatureEnabled("sorterLeds", audience),
    isCaptureStillCardTimeoutEnabled: isFeatureEnabled(
      "captureStillCardTimeout",
      audience,
    ),
    isFoilLightingCalibrationEnabled: isFeatureEnabled(
      "foilLightingCalibration",
      audience,
    ),
    isOverlappingRoutesEnabled: isFeatureEnabled("overlappingRoutes", audience),
  };
}

export function withFlaggedDeviceFields<
  T extends {
    ledBrightness: number;
    captureStillCardTimeoutMs: number;
    foilLightingSettings: FoilLightingDetectionSettings | null;
    overlappingRoutes: boolean;
  },
>(device: T, flags: DeviceFieldFlags) {
  const {
    ledBrightness,
    captureStillCardTimeoutMs,
    foilLightingSettings,
    overlappingRoutes,
    ...withoutFlaggedFields
  } = device;
  return {
    ...withoutFlaggedFields,
    ...(flags.isSorterLedsEnabled ? { ledBrightness } : {}),
    ...(flags.isCaptureStillCardTimeoutEnabled
      ? { captureStillCardTimeoutMs }
      : {}),
    ...(flags.isFoilLightingCalibrationEnabled ? { foilLightingSettings } : {}),
    ...(flags.isOverlappingRoutesEnabled ? { overlappingRoutes } : {}),
  };
}

export function parseFoilLightingSettings(
  value: unknown,
): FoilLightingDetectionSettings | null {
  const parsed = foilLightingDetectionSettingsSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export function toDevice(row: {
  guid: string | null;
  name: string;
  hardwareId: string | null;
  scanCoverage: number | null;
  scanOffsetX: number | null;
  scanOffsetY: number | null;
  captureSettleDelayMs: number | null;
  captureStillCardTimeoutMs: number | null;
  matchesNeeded: number | null;
  feederStopPulse: number | null;
  checkBothOrientations: boolean | null;
  flipCamera: boolean;
  moduleCount: number;
  channelLayout: string | null;
  setupCompletedAt: Date | null;
  pipelinedFeed: boolean;
  overlappingRoutes: boolean;
  autoConnect: boolean;
  testOnConnect: boolean;
  ledBrightness: number | null;
  foilLightingSettings: unknown;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    guid: row.guid!,
    name: row.name,
    hardwareId: row.hardwareId,
    scanRegion: toScanRegion(row),
    captureSettleDelayMs:
      row.captureSettleDelayMs ?? DEFAULT_CAPTURE_SETTLE_DELAY_MS,
    captureStillCardTimeoutMs:
      row.captureStillCardTimeoutMs ?? DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS,
    matchesNeeded: row.matchesNeeded ?? DEFAULT_MATCHES_NEEDED,
    feederStopPulse: row.feederStopPulse,
    checkBothOrientations:
      row.checkBothOrientations ?? DEFAULT_CHECK_BOTH_ORIENTATIONS,
    flipCamera: row.flipCamera,
    moduleCount: row.moduleCount,
    channelLayout: row.channelLayout,
    setupCompletedAt: row.setupCompletedAt?.toISOString() ?? null,
    pipelinedFeed: row.pipelinedFeed,
    overlappingRoutes: row.overlappingRoutes,
    autoConnect: row.autoConnect,
    testOnConnect: row.testOnConnect,
    ledBrightness: row.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS,
    foilLightingSettings: parseFoilLightingSettings(row.foilLightingSettings),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
