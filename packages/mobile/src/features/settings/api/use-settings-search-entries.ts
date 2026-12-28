import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useIsManapoolReleased } from "@/features/business/api/use-marketplace-listings-enabled";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSettingsRegroupEnabled } from "@/features/settings/api/use-settings-regroup-enabled";
import { useActiveOrgId } from "@/hooks/use-org";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/config";
import { SETTINGS_SEARCH_DEFINITIONS } from "@/lib/constants/settings-search";
import type { SettingsSectionLink } from "@/lib/interfaces/settings";
import type { SettingsSearchCondition, SettingsSearchEntry } from "@/lib/interfaces/settings-search";

export function useSettingsSearchEntries(sectionLinks: readonly SettingsSectionLink[]): SettingsSearchEntry[] {
  const { t } = useTranslation();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const flags = billing.data?.featureFlags;
  const isRegrouped = useSettingsRegroupEnabled();
  const conditions: Record<SettingsSearchCondition, boolean> = {
    businessTools: useHasBusinessTools(),
    hosted: IS_HOSTED_INSTANCE,
    selfHosted: !IS_HOSTED_INSTANCE,
    sorterLeds: flags?.sorterLeds === true && flags?.sorterLedControls === true,
    manapool: useIsManapoolReleased(),
    fullResolutionPhotos: flags?.fullResolutionScanPhotos === true && billing.data?.fullResolutionScanPhotos === true,
  };

  const pageEntries = sectionLinks.map((section) => ({
    key: section.path,
    path: section.path,
    icon: section.icon,
    title: t(`settings.sections.${section.key}.title`),
    context: t(`settings.sections.${section.key}.description`),
    otherTexts: [],
  }));
  const settingEntries = SETTINGS_SEARCH_DEFINITIONS.flatMap((definition) => {
    const { featureFlag, condition } = definition;
    if (featureFlag && flags?.[featureFlag] !== true) return [];
    if (condition && !conditions[condition]) return [];
    const path = (!isRegrouped && definition.ungroupedPath) || definition.path;
    const section = sectionLinks.find((link) => link.path === path);
    if (!section) return [];
    return [
      {
        key: definition.titleKey,
        path,
        icon: section.icon,
        title: t(definition.titleKey),
        context: t(`settings.sections.${section.key}.title`),
        otherTexts: [
          ...(definition.textKeys ?? []).map((textKey) => t(textKey)),
          t(definition.titleKey.replace(/\.heading$/, ".description"), { defaultValue: "" }),
        ],
      },
    ];
  });
  return [...pageEntries, ...settingEntries];
}
