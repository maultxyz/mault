import type { FeatureFlagKey } from "./feature-flags.interface";
import type { PlanFeatureKey, PlanLimitKey } from "./plans.interface";

export interface PlanComparisonRow {
  key: string;
  planFeature?: PlanFeatureKey;
  planLimit?: PlanLimitKey;
  releaseFlags?: readonly FeatureFlagKey[];
}

export interface PlanComparisonGroup {
  key: string;
  rows: readonly PlanComparisonRow[];
}
