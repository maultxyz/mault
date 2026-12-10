import {
  DATA_SECTION_KEYS,
  DEFAULT_DATA_SECTIONS,
  type DataSectionKey,
  type DataSections,
  type ResolvedFeatureFlags,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import type { Transaction } from "../db";
import { platformAppSettings } from "../db/schema";
import { PLATFORM_APP_SETTINGS_ID } from "./constants/app-settings";
import { isFeatureEnabled } from "./feature-flags";

let storedDataSections: DataSections = DEFAULT_DATA_SECTIONS;

function dataSectionSwitchesAreReleased(): boolean {
  return isFeatureEnabled("dataSectionSwitches", { orgId: null, isStaff: true });
}

export function dataSectionsFromDisabledKeys(disabledKeys: readonly string[]): DataSections {
  return Object.fromEntries(
    DATA_SECTION_KEYS.map((key) => [key, !disabledKeys.includes(key)]),
  ) as DataSections;
}

export function rememberStoredDataSections(disabledKeys: readonly string[]): void {
  storedDataSections = dataSectionsFromDisabledKeys(disabledKeys);
}

export function getStoredDataSections(): DataSections {
  return storedDataSections;
}

export function getDataSections(): DataSections {
  return dataSectionSwitchesAreReleased() ? storedDataSections : DEFAULT_DATA_SECTIONS;
}

export function dataSectionIsOn(key: DataSectionKey): boolean {
  return getDataSections()[key];
}

export async function saveDataSections(tx: Transaction, dataSections: DataSections): Promise<void> {
  await tx
    .update(platformAppSettings)
    .set({
      disabledDataSections: DATA_SECTION_KEYS.filter((key) => !dataSections[key]),
      updatedAt: new Date(),
    })
    .where(eq(platformAppSettings.id, PLATFORM_APP_SETTINGS_ID));
}

export function featureFlagsWithDataSections(flags: ResolvedFeatureFlags): ResolvedFeatureFlags {
  return dataSectionIsOn("changeHistory") ? flags : { ...flags, cardActivity: false };
}
