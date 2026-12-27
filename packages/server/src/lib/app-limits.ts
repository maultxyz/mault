import { appLimitsSchema, DEFAULT_APP_LIMITS, type AppLimits } from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { platformAppSettings } from "../db/schema";
import { PLATFORM_APP_SETTINGS_ID } from "./constants/app-settings";
import { rememberStoredDataSections } from "./data-sections";
import { rememberStoredShowsMatchConfidence } from "./match-confidence";
import { rememberStoredVisionWork } from "./vision-work";

let cachedLimits: AppLimits = DEFAULT_APP_LIMITS;

export function getAppLimits(): AppLimits {
  return cachedLimits;
}

export async function refreshAppLimits(): Promise<AppLimits> {
  const row = await db.query.platformAppSettings.findFirst({
    where: eq(platformAppSettings.id, PLATFORM_APP_SETTINGS_ID),
  });
  const parsed = row
    ? appLimitsSchema.safeParse({ storageLocationsPerOrg: row.storageLocationsPerOrg })
    : null;
  cachedLimits = parsed?.success ? parsed.data : DEFAULT_APP_LIMITS;
  rememberStoredDataSections(row?.disabledDataSections ?? []);
  rememberStoredVisionWork(row ?? null);
  rememberStoredShowsMatchConfidence(row?.showsMatchConfidence ?? null);
  return cachedLimits;
}

export async function saveAppLimits(tx: Transaction, limits: AppLimits): Promise<void> {
  const values = { id: PLATFORM_APP_SETTINGS_ID, ...limits, updatedAt: new Date() };
  await tx
    .insert(platformAppSettings)
    .values(values)
    .onConflictDoUpdate({ target: platformAppSettings.id, set: values });
}
