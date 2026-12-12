import {
  DEFAULT_VISION_WORK_LOCATIONS,
  visionWorkLocationsSchema,
  type VisionWorkKind,
  type VisionWorkLocations,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import type { Transaction } from "../db";
import { platformAppSettings } from "../db/schema";
import { PLATFORM_APP_SETTINGS_ID } from "./constants/app-settings";
import { isFeatureEnabled } from "./feature-flags";

let storedVisionWork: VisionWorkLocations = DEFAULT_VISION_WORK_LOCATIONS;

export function visionWorkSettingsAreReleased(): boolean {
  return isFeatureEnabled("clientVisionWork", { orgId: null, isStaff: true });
}

export function rememberStoredVisionWork(stored: {
  embeddingWorkLocation: string;
  ocrWorkLocation: string;
} | null): void {
  const parsed = stored
    ? visionWorkLocationsSchema.safeParse({
        embedding: stored.embeddingWorkLocation,
        ocr: stored.ocrWorkLocation,
      })
    : null;
  storedVisionWork = parsed?.success ? parsed.data : DEFAULT_VISION_WORK_LOCATIONS;
}

export function getStoredVisionWork(): VisionWorkLocations {
  return storedVisionWork;
}

export function getVisionWork(): VisionWorkLocations {
  return visionWorkSettingsAreReleased() ? storedVisionWork : DEFAULT_VISION_WORK_LOCATIONS;
}

export function clientDoesVisionWork(kind: VisionWorkKind): boolean {
  return getVisionWork()[kind] === "client";
}

export async function saveVisionWork(
  tx: Transaction,
  visionWork: VisionWorkLocations,
): Promise<void> {
  await tx
    .update(platformAppSettings)
    .set({
      embeddingWorkLocation: visionWork.embedding,
      ocrWorkLocation: visionWork.ocr,
      updatedAt: new Date(),
    })
    .where(eq(platformAppSettings.id, PLATFORM_APP_SETTINGS_ID));
}
