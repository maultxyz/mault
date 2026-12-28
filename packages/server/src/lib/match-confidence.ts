import { DEFAULT_SHOWS_MATCH_CONFIDENCE } from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import type { Transaction } from "../db";
import { platformAppSettings } from "../db/schema";
import { PLATFORM_APP_SETTINGS_ID } from "./constants/app-settings";
import { isFeatureEnabled } from "./feature-flags";

let storedShowsMatchConfidence = DEFAULT_SHOWS_MATCH_CONFIDENCE;

export function matchConfidenceSettingIsReleased(): boolean {
  return isFeatureEnabled("matchConfidenceSetting", { orgId: null, isStaff: true });
}

export function rememberStoredShowsMatchConfidence(showsMatchConfidence: boolean | null): void {
  storedShowsMatchConfidence = showsMatchConfidence ?? DEFAULT_SHOWS_MATCH_CONFIDENCE;
}

export function getStoredShowsMatchConfidence(): boolean {
  return storedShowsMatchConfidence;
}

export async function saveShowsMatchConfidence(
  tx: Transaction,
  showsMatchConfidence: boolean,
): Promise<void> {
  await tx
    .update(platformAppSettings)
    .set({ showsMatchConfidence, updatedAt: new Date() })
    .where(eq(platformAppSettings.id, PLATFORM_APP_SETTINGS_ID));
}
