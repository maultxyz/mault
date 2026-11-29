import { FEATURE_FLAG_KEYS } from "./constants/feature-flags.constant";
import type {
  FeatureFlagAudience,
  FeatureFlagSetting,
  FeatureFlagSettings,
  ResolvedFeatureFlags,
} from "./interfaces/feature-flags.interface";

export function defaultFeatureFlagSettings(): FeatureFlagSettings {
  return Object.fromEntries(
    FEATURE_FLAG_KEYS.map((key) => [key, { rollout: "off", organizationIds: [] }]),
  ) as FeatureFlagSettings;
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
  return Object.fromEntries(
    FEATURE_FLAG_KEYS.map((key) => [key, isFeatureFlagOn(settings[key], audience)]),
  ) as ResolvedFeatureFlags;
}
