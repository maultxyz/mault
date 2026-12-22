import {
  FEATURE_FLAG_KEYS,
  type FeatureFlagKey,
  type FeatureFlagSettings,
} from "@magic-vault/shared";
import { db } from "../db";
import { platformFeatureFlags } from "../db/schema";
import { refreshFeatureFlags, saveFeatureFlags } from "./feature-flags";
import type {
  FeatureFlagSwitchesOptions,
  FeatureFlagSwitchesResult,
} from "./interfaces/feature-flag-switches";

export function knownFeatureFlagKeys(value: string): FeatureFlagKey[] {
  const knownKeys: readonly string[] = FEATURE_FLAG_KEYS;
  return value
    .split(",")
    .map((key) => key.trim())
    .filter((key): key is FeatureFlagKey => knownKeys.includes(key));
}

function offFeatureFlagKeys(settings: FeatureFlagSettings): FeatureFlagKey[] {
  return FEATURE_FLAG_KEYS.filter((key) => settings[key].rollout === "off");
}

export async function loadFeatureFlagSwitches(): Promise<FeatureFlagSwitchesResult> {
  return { changed: false, off: offFeatureFlagKeys(await refreshFeatureFlags()) };
}

export async function applyFeatureFlagSwitches(
  offKeys: readonly FeatureFlagKey[],
  { onlyUnsavedFlags }: FeatureFlagSwitchesOptions,
): Promise<FeatureFlagSwitchesResult> {
  const current = await refreshFeatureFlags();
  const savedKeys = onlyUnsavedFlags
    ? new Set(
        (await db.select({ key: platformFeatureFlags.key }).from(platformFeatureFlags)).map(
          (row) => row.key,
        ),
      )
    : new Set<string>();
  const next: FeatureFlagSettings = { ...current };
  let changed = false;
  for (const key of FEATURE_FLAG_KEYS) {
    if (savedKeys.has(key)) continue;
    const rollout = offKeys.includes(key) ? "off" : "everyone";
    if (current[key].rollout === rollout) continue;
    next[key] = { rollout, organizationIds: current[key].organizationIds };
    changed = true;
  }
  if (!changed) return { changed, off: offFeatureFlagKeys(current) };
  return { changed, off: offFeatureFlagKeys(await saveFeatureFlags(next)) };
}
