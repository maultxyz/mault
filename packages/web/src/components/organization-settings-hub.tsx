import { SettingsHub } from "@/components/settings-hub";
import { usePlanLockedPath } from "@/hooks/use-plan-locked-path";
import { useSettingsSections } from "@/hooks/use-settings-sections";
import { SETTINGS_PATHS, SETTINGS_SECTION_GROUPS } from "@/lib/constants/settings";
import { useTranslation } from "react-i18next";

export function OrganizationSettingsHub() {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const sections = useSettingsSections();
  const { planLockFor } = usePlanLockedPath();

  return (
    <SettingsHub
      label={tCommon("a11y.settingsNavigation")}
      groups={SETTINGS_SECTION_GROUPS.map((group) => ({
        key: group,
        label: t(`groups.${group}`),
        items: sections
          .filter((section) => section.group === group)
          .map((section) => {
            const to = `${SETTINGS_PATHS.root}/${section.path}`;
            return {
              to,
              icon: section.icon,
              label: t(section.labelKey),
              description: t(section.introKey),
              lock: planLockFor(to),
            };
          }),
      }))}
    />
  );
}
