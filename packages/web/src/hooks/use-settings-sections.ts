import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { SETTINGS_SECTIONS } from "@/lib/constants/settings";

export function useSettingsSections() {
  const hasBusinessTools = useHasBusinessTools();
  const enabledFeatureFlags = {
    lookingForList: useFeatureFlag("lookingForList"),
    marketplaceSync: useFeatureFlag("marketplaceSync"),
  };
  const isLedRulesEnabled = useFeatureFlag("ledRules");
  return SETTINGS_SECTIONS.filter(
    (section) =>
      (!("hostedOnly" in section) || IS_HOSTED_INSTANCE) &&
      (section.path !== "pricing" || !hasBusinessTools) &&
      (!("featureFlag" in section) || enabledFeatureFlags[section.featureFlag]),
  ).map((section) =>
    "ledRulesLabelKey" in section && isLedRulesEnabled
      ? { ...section, labelKey: section.ledRulesLabelKey, introKey: section.ledRulesIntroKey }
      : { ...section, introKey: `sectionIntros.${section.path}` as const },
  );
}
