import {
  DEFAULT_CAPTURE_SETTLE_DELAY_MS,
  DEFAULT_CHECK_BOTH_ORIENTATIONS,
  DEFAULT_MATCHES_NEEDED,
  SORTER_LED_DEFAULT_BRIGHTNESS,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { isPlatformStaff, type AppEnv } from "../../middleware/auth";
import { toScanRegion } from "../org-settings/shared";

export async function isSorterLedsEnabledFor(c: Context<AppEnv>) {
  return isFeatureEnabled("sorterLeds", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export function withSorterLedFields<T extends { ledBrightness: number }>(
  device: T,
  isSorterLedsEnabled: boolean,
): T | Omit<T, "ledBrightness"> {
  const { ledBrightness, ...withoutLedFields } = device;
  return isSorterLedsEnabled ? { ...withoutLedFields, ledBrightness } : withoutLedFields;
}

export function toDevice(row: {
  guid: string | null;
  name: string;
  hardwareId: string | null;
  scanCoverage: number | null;
  scanOffsetX: number | null;
  scanOffsetY: number | null;
  captureSettleDelayMs: number | null;
  matchesNeeded: number | null;
  feederStopPulse: number | null;
  checkBothOrientations: boolean | null;
  flipCamera: boolean;
  moduleCount: number;
  channelLayout: string | null;
  setupCompletedAt: Date | null;
  pipelinedFeed: boolean;
  autoConnect: boolean;
  testOnConnect: boolean;
  ledBrightness: number | null;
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
    matchesNeeded: row.matchesNeeded ?? DEFAULT_MATCHES_NEEDED,
    feederStopPulse: row.feederStopPulse,
    checkBothOrientations:
      row.checkBothOrientations ?? DEFAULT_CHECK_BOTH_ORIENTATIONS,
    flipCamera: row.flipCamera,
    moduleCount: row.moduleCount,
    channelLayout: row.channelLayout,
    setupCompletedAt: row.setupCompletedAt?.toISOString() ?? null,
    pipelinedFeed: row.pipelinedFeed,
    autoConnect: row.autoConnect,
    testOnConnect: row.testOnConnect,
    ledBrightness: row.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
