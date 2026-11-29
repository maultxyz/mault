import type { FeatureFlagsFormValues } from "@/schemas/feature-flags.schema";
import { FEATURE_FLAG_KEYS, type FeatureFlagSettings } from "@magic-vault/shared";

export function featureFlagsToFormValues(settings: FeatureFlagSettings): FeatureFlagsFormValues {
  return {
    flags: Object.fromEntries(
      FEATURE_FLAG_KEYS.map((key) => [
        key,
        {
          rollout: settings[key].rollout,
          organizationIdsText: settings[key].organizationIds.join("\n"),
        },
      ]),
    ) as FeatureFlagsFormValues["flags"],
  };
}

export function featureFlagsFromFormValues(values: FeatureFlagsFormValues): FeatureFlagSettings {
  return Object.fromEntries(
    FEATURE_FLAG_KEYS.map((key) => [
      key,
      {
        rollout: values.flags[key].rollout,
        organizationIds: values.flags[key].organizationIdsText
          .split(/[\s,]+/)
          .map((organizationId) => organizationId.trim())
          .filter(Boolean),
      },
    ]),
  ) as FeatureFlagSettings;
}
