import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";

export function useSoundAndLightRulesEnabled(): boolean {
  const isLedRulesEnabled = useFeatureFlag("ledRules");
  const isSoundAndLightRulesEnabled = useFeatureFlag("soundAndLightRules");
  return isLedRulesEnabled && isSoundAndLightRulesEnabled;
}
