import {
  FEATURE_FLAG_KEYS,
  defaultFeatureFlagSettings,
  featureFlagSettingsSchema,
  isFeatureFlagOn,
  resolveFeatureFlags,
  withFeatureFlagDefaults,
  type FeatureFlagAudience,
  type FeatureFlagKey,
  type FeatureFlagRolloutChangedAt,
  type FeatureFlagSettings,
  type ResolvedFeatureFlags,
} from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { platformFeatureFlags } from "../db/schema";

let cachedSettings: FeatureFlagSettings = defaultFeatureFlagSettings();

export function isFeatureEnabled(key: FeatureFlagKey, audience: FeatureFlagAudience): boolean {
  return isFeatureFlagOn(cachedSettings[key], audience);
}

export function resolvedFeatureFlags(audience: FeatureFlagAudience): ResolvedFeatureFlags {
  return resolveFeatureFlags(cachedSettings, audience);
}

export function parseFeatureFlagSettings(input: unknown): FeatureFlagSettings | null {
  const parsed = featureFlagSettingsSchema.safeParse(input);
  if (!parsed.success) return null;
  return withFeatureFlagDefaults(
    Object.fromEntries(
      Object.entries(parsed.data.flags).flatMap(([key, setting]) =>
        setting
          ? [[key, { rollout: setting.rollout, organizationIds: [...new Set(setting.organizationIds)] }]]
          : [],
      ),
    ),
  );
}

export async function refreshFeatureFlags(): Promise<FeatureFlagSettings> {
  const rows = await db.select().from(platformFeatureFlags);
  const knownKeys: readonly string[] = FEATURE_FLAG_KEYS;
  const stored = Object.fromEntries(
    rows
      .filter((row) => knownKeys.includes(row.key))
      .map((row) => [row.key, { rollout: row.rollout, organizationIds: row.organizationIds }]),
  );
  cachedSettings = parseFeatureFlagSettings({ flags: stored }) ?? defaultFeatureFlagSettings();
  return cachedSettings;
}

export async function saveFeatureFlags(settings: FeatureFlagSettings): Promise<FeatureFlagSettings> {
  const updatedAt = new Date();
  for (const key of FEATURE_FLAG_KEYS) {
    const values = {
      key,
      rollout: settings[key].rollout,
      organizationIds: settings[key].organizationIds,
      updatedAt,
    };
    await db
      .insert(platformFeatureFlags)
      .values({ ...values, rolloutChangedAt: updatedAt })
      .onConflictDoUpdate({
        target: platformFeatureFlags.key,
        set: {
          ...values,
          rolloutChangedAt: sql`CASE WHEN ${platformFeatureFlags.rollout} IS DISTINCT FROM excluded.rollout THEN excluded.rollout_changed_at ELSE ${platformFeatureFlags.rolloutChangedAt} END`,
        },
      });
  }
  return refreshFeatureFlags();
}

export async function loadFeatureFlagRolloutChangedAt(): Promise<FeatureFlagRolloutChangedAt> {
  const rows = await db
    .select({ key: platformFeatureFlags.key, rolloutChangedAt: platformFeatureFlags.rolloutChangedAt })
    .from(platformFeatureFlags);
  const knownKeys: readonly string[] = FEATURE_FLAG_KEYS;
  return Object.fromEntries(
    rows
      .filter((row) => knownKeys.includes(row.key))
      .map((row) => [row.key, row.rolloutChangedAt?.toISOString() ?? null]),
  );
}
