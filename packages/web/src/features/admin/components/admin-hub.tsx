import { SettingsHub } from "@/components/settings-hub";
import { useAdminSections } from "@/hooks/use-admin-sections";
import { ADMIN_PATH, ADMIN_SECTION_GROUPS } from "@/lib/constants/admin";
import { useTranslation } from "react-i18next";

export function AdminHub() {
  const { t } = useTranslation("admin");
  const { t: tCommon } = useTranslation("common");
  const sections = useAdminSections();

  return (
    <SettingsHub
      label={tCommon("a11y.adminNavigation")}
      groups={ADMIN_SECTION_GROUPS.map((group) => ({
        key: group,
        label: t(`groups.${group}`),
        items: sections
          .filter((section) => section.group === group)
          .map((section) => ({
            to: `${ADMIN_PATH}/${section.path}`,
            icon: section.icon,
            label: t(section.labelKey),
            description: t(section.introKey),
          })),
      }))}
    />
  );
}
