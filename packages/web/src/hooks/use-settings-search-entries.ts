import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { useScanningSettingsVisibility } from "@/features/companies/api/use-scanning-settings-visibility";
import { useFeatureFlagLookup } from "@/features/feature-flags/api/use-feature-flag-lookup";
import { useSoundAndLightRulesEnabled } from "@/features/led-rules/api/use-sound-and-light-rules-enabled";
import { useAdminSections } from "@/hooks/use-admin-sections";
import { usePlanLockedPath } from "@/hooks/use-plan-locked-path";
import { useRole } from "@/hooks/use-role";
import { useSettingsSections } from "@/hooks/use-settings-sections";
import { ADMIN_PATH } from "@/lib/constants/admin";
import { AUTH_PROVIDER } from "@/lib/constants/auth";
import {
  CALIBRATE_PATH,
  CALIBRATION_SECTION_PATHS,
  CALIBRATION_SECTIONS,
} from "@/lib/constants/calibration";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import {
  ADMIN_SETTINGS_SEARCH_NAMESPACES,
  SETTINGS_SEARCH_DEFINITIONS,
  SETTINGS_SEARCH_NAMESPACES,
} from "@/lib/constants/settings-search";
import type {
  SettingsSearchArea,
  SettingsSearchCondition,
  SettingsSearchEntry,
  SettingsSearchPage,
  SettingsSearchScope,
} from "@/lib/interfaces/settings-search";
import { buildSettingsSearchEntries } from "@/lib/settings-search-entries";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function useSettingsSearchEntries({ area, page }: SettingsSearchScope): { entries: SettingsSearchEntry[]; isReady: boolean } {
  const { isAdmin } = useRole();
  const { t, ready } = useTranslation(
    area === "admin"
      ? [...SETTINGS_SEARCH_NAMESPACES, ...ADMIN_SETTINGS_SEARCH_NAMESPACES]
      : [...SETTINGS_SEARCH_NAMESPACES],
  );
  const settingsSections = useSettingsSections();
  const adminSections = useAdminSections();
  const { planLockFor } = usePlanLockedPath();
  const isFlagEnabled = useFeatureFlagLookup();
  const scanning = useScanningSettingsVisibility();
  const hasBusinessTools = useHasBusinessTools();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const hasUnifiedSoundRules = useSoundAndLightRulesEnabled();

  const entries = useMemo(() => {
    if (!ready) return [];
    const conditions: Record<SettingsSearchCondition, boolean> = {
      neonAuth: AUTH_PROVIDER !== "local",
      localAuth: AUTH_PROVIDER === "local",
      hosted: IS_HOSTED_INSTANCE,
      selfHosted: !IS_HOSTED_INSTANCE,
      businessTools: hasBusinessTools,
      platformAdmin: isAdmin,
      separateSoundRules: !hasUnifiedSoundRules,
      sorterLeds: scanning.showsSorterLeds,
      fullResolutionPhotos: scanning.showsFullResolutionPhotos,
      controlCards: scanning.showsControlCards,
      secondAttempt: scanning.showsSecondAttempt,
      scanTiming: scanning.showsTiming,
      marketplaceListings: canListOnMarketplaces,
    };
    const pagesByArea: Record<SettingsSearchArea, () => SettingsSearchPage[]> = {
      settings: () =>
        settingsSections.map((section) => ({
          path: section.path,
          to: `${SETTINGS_PATHS.root}/${section.path}`,
          icon: section.icon,
          label: t(`settings:${section.labelKey}`),
          description: t(`settings:${section.introKey}`),
        })),
      sorter: () =>
        CALIBRATION_SECTIONS.map(({ section, icon }) => ({
          path: section,
          to: `${CALIBRATE_PATH}/${CALIBRATION_SECTION_PATHS[section]}`,
          icon,
          label: t(`calibration:sections.${section}`),
          description: t(`calibration:sectionIntros.${section}`),
        })),
      admin: () =>
        adminSections.map((section) => ({
          path: section.path,
          to: `${ADMIN_PATH}/${section.path}`,
          icon: section.icon,
          label: t(`admin:${section.labelKey}`),
          description: t(`admin:${section.introKey}`),
        })),
    };
    return buildSettingsSearchEntries({
      scope: { area, page },
      pages: pagesByArea[area]().filter((candidate) => !planLockFor(candidate.to)?.isDisabled),
      definitions: SETTINGS_SEARCH_DEFINITIONS,
      usesRegroupedSettings: isFlagEnabled("settingsRegroup"),
      translate: (key) => t(key, { defaultValue: "" }),
      isShown: ({ featureFlag, condition }) =>
        (!featureFlag || isFlagEnabled(featureFlag)) && (!condition || conditions[condition]),
    });
  }, [
    ready,
    t,
    settingsSections,
    adminSections,
    planLockFor,
    isFlagEnabled,
    scanning,
    hasBusinessTools,
    canListOnMarketplaces,
    hasUnifiedSoundRules,
    isAdmin,
    area,
    page,
  ]);

  return { entries, isReady: ready };
}
