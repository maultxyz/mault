import { RELATIVE_TIME_DAY_MS, type FeatureFlagKey, type FeatureFlagRolloutChangedAt } from "@magic-vault/shared";

export function daysSinceRolloutChange(
  rolloutChangedAt: FeatureFlagRolloutChangedAt,
  key: FeatureFlagKey,
  now: number,
): number | null {
  const changedAt = rolloutChangedAt[key];
  return changedAt ? Math.max(0, Math.floor((now - Date.parse(changedAt)) / RELATIVE_TIME_DAY_MS)) : null;
}
