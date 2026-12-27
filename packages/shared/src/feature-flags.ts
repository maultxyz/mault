import { PLAN_COMPARISON_GROUPS } from "./constants/plan-comparison.constant";
import { FEATURE_FLAG_KEYS } from "./constants/feature-flags.constant";
import { PLAN_KEY_RELEASE_FLAGS } from "./constants/plans.constant";
import type {
  FeatureFlagAudience,
  FeatureFlagSetting,
  FeatureFlagSettings,
  ResolvedFeatureFlags,
} from "./interfaces/feature-flags.interface";
import type { FeatureFlagKey } from "./interfaces/feature-flags.interface";
import type { PlanFeatureOrLimitKey } from "./interfaces/plans.interface";

export function defaultFeatureFlagSettings(): FeatureFlagSettings {
  const settings: Partial<FeatureFlagSettings> = {};
  for (const key of FEATURE_FLAG_KEYS) settings[key] = { rollout: "off", organizationIds: [] };
  return settings as FeatureFlagSettings;
}

export function withFeatureFlagDefaults(stored: Partial<FeatureFlagSettings>): FeatureFlagSettings {
  return { ...defaultFeatureFlagSettings(), ...stored };
}

export function isFeatureFlagOn(setting: FeatureFlagSetting, audience: FeatureFlagAudience): boolean {
  if (setting.rollout === "everyone") return true;
  if (setting.rollout === "off") return false;
  if (audience.isStaff) return true;
  return (
    setting.rollout === "organizations" &&
    audience.orgId != null &&
    setting.organizationIds.includes(audience.orgId)
  );
}

export function resolveFeatureFlags(
  settings: FeatureFlagSettings,
  audience: FeatureFlagAudience,
): ResolvedFeatureFlags {
  const resolved: Partial<ResolvedFeatureFlags> = {};
  for (const key of FEATURE_FLAG_KEYS) resolved[key] = isFeatureFlagOn(settings[key], audience);
  return resolved as ResolvedFeatureFlags;
}

export function unreleasedPlanKeys(
  isReleasedToEveryone: (flag: FeatureFlagKey) => boolean,
): PlanFeatureOrLimitKey[] {
  return (Object.entries(PLAN_KEY_RELEASE_FLAGS) as [PlanFeatureOrLimitKey, FeatureFlagKey][])
    .filter(([, flag]) => !isReleasedToEveryone(flag))
    .map(([key]) => key);
}

export function unreleasedPlanComparisonRows(
  isReleasedToEveryone: (flag: FeatureFlagKey) => boolean,
): string[] {
  const unreleasedKeys = unreleasedPlanKeys(isReleasedToEveryone);
  return PLAN_COMPARISON_GROUPS.flatMap((group) => group.rows)
    .filter(
      ({ planFeature, planLimit, releaseFlags = [] }) =>
        (planFeature && unreleasedKeys.includes(planFeature)) ||
        (planLimit && unreleasedKeys.includes(planLimit)) ||
        !releaseFlags.every(isReleasedToEveryone),
    )
    .map((row) => row.key);
}
