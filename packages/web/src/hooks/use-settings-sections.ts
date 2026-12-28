import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { REGROUPED_SETTINGS_SECTIONS, SETTINGS_SECTIONS } from "@/lib/constants/settings";

export function useSettingsSections() {
  const hasBusinessTools = useHasBusinessTools();
  const isMobile = useIsMobile();
  const enabledFeatureFlags = {
    lookingForList: useFeatureFlag("lookingForList"),
    marketplaceSync: useFeatureFlag("marketplaceSync"),
    customCsvExports: useFeatureFlag("customCsvExports"),
  };
  const hasMobileAccountTools = useFeatureFlag("mobileAccountTools");
  const isLedRulesEnabled = useFeatureFlag("ledRules");
  const isRegrouped = useFeatureFlag("settingsRegroup");
  const sections = isRegrouped
    ? REGROUPED_SETTINGS_SECTIONS
    : SETTINGS_SECTIONS.map((section) => ({
        ...section,
        introKey: `sectionIntros.${section.path}` as const,
      }));
  return sections
    .filter(
      (section) =>
        (!("hostedOnly" in section) || IS_HOSTED_INSTANCE) &&
        (section.path !== "pricing" || !hasBusinessTools) &&
        (!("featureFlag" in section) || enabledFeatureFlags[section.featureFlag]) &&
        (!("mobileFeatureFlag" in section) || !isMobile || hasMobileAccountTools),
    )
    .map((section) =>
      "ledRulesLabelKey" in section && isLedRulesEnabled
        ? { ...section, labelKey: section.ledRulesLabelKey, introKey: section.ledRulesIntroKey }
        : section,
    );
}
