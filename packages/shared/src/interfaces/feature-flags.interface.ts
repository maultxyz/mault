import type { FEATURE_FLAG_KEYS, FEATURE_FLAG_ROLLOUTS } from "../constants/feature-flags.constant";

export type FeatureFlagKey = (typeof FEATURE_FLAG_KEYS)[number];

export type FeatureFlagRollout = (typeof FEATURE_FLAG_ROLLOUTS)[number];

export interface FeatureFlagSetting {
  rollout: FeatureFlagRollout;
  organizationIds: string[];
}

export type FeatureFlagSettings = Record<FeatureFlagKey, FeatureFlagSetting>;

export type ResolvedFeatureFlags = Record<FeatureFlagKey, boolean>;

export interface FeatureFlagAudience {
  orgId: string | null;
  isStaff: boolean;
}

export interface ResolvedFeatureFlagsResponse {
  featureFlags: ResolvedFeatureFlags;
}

export type FeatureFlagRolloutChangedAt = Partial<Record<FeatureFlagKey, string | null>>;

export interface AdminFeatureFlagsResponse {
  flags: FeatureFlagSettings;
  rolloutChangedAt: FeatureFlagRolloutChangedAt;
}
