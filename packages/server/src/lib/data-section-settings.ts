import { DATA_SECTION_KEYS, type DataSectionKey, type DataSections } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { platformAppSettings, platformFeatureFlags } from "../db/schema";
import { getAppLimits, refreshAppLimits } from "./app-limits";
import { PLATFORM_APP_SETTINGS_ID } from "./constants/app-settings";
import { DATA_SECTION_SWITCHES_FLAG_KEY } from "./constants/data-section-settings";
import { getDataSections, saveDataSections } from "./data-sections";
import { refreshFeatureFlags } from "./feature-flags";
import type { DataSectionsApplyResult } from "./interfaces/data-section-settings";

export function parseDataSectionKeys(value: string): DataSectionKey[] {
  const keys = value
    .split(",")
    .map((key) => key.trim())
    .filter(Boolean);
  const knownKeys: readonly string[] = DATA_SECTION_KEYS;
  const unknownKeys = keys.filter((key) => !knownKeys.includes(key));
  if (unknownKeys.length > 0) {
    throw new Error(
      `Unknown data sections: ${unknownKeys.join(", ")}. Known: ${DATA_SECTION_KEYS.join(", ")}.`,
    );
  }
  return keys as DataSectionKey[];
}

export async function loadEffectiveDataSections(): Promise<DataSections> {
  await Promise.all([refreshFeatureFlags(), refreshAppLimits()]);
  return getDataSections();
}

export async function applyDataSections(
  disabledKeys: readonly DataSectionKey[],
): Promise<DataSectionsApplyResult> {
  const before = await loadEffectiveDataSections();
  const wanted = Object.fromEntries(
    DATA_SECTION_KEYS.map((key) => [key, !disabledKeys.includes(key)]),
  ) as DataSections;
  const changed = DATA_SECTION_KEYS.some((key) => before[key] !== wanted[key]);
  if (!changed) return { changed, dataSections: before };
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .insert(platformAppSettings)
      .values({ id: PLATFORM_APP_SETTINGS_ID, ...getAppLimits(), updatedAt: now })
      .onConflictDoNothing({ target: platformAppSettings.id });
    await saveDataSections(tx, wanted);
    if (disabledKeys.length > 0) {
      await tx
        .insert(platformFeatureFlags)
        .values({
          key: DATA_SECTION_SWITCHES_FLAG_KEY,
          rollout: "everyone",
          organizationIds: [],
          rolloutChangedAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: platformFeatureFlags.key,
          set: {
            rollout: "everyone",
            updatedAt: now,
            rolloutChangedAt: sql`CASE WHEN ${platformFeatureFlags.rollout} IS DISTINCT FROM 'everyone' THEN excluded.rollout_changed_at ELSE ${platformFeatureFlags.rolloutChangedAt} END`,
          },
        });
    }
  });
  return { changed, dataSections: await loadEffectiveDataSections() };
}
