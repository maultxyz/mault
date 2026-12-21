import type { FeatureFlagKey } from "@magic-vault/shared";

export interface FeatureFlagSwitchesResult {
  changed: boolean;
  off: FeatureFlagKey[];
}

export interface FeatureFlagSwitchesOptions {
  onlyUnsavedFlags: boolean;
}
