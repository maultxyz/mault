import { useQuery } from "@tanstack/react-query";
import { BUSINESS_BASIC_PERMISSION_KEYS } from "@magic-vault/shared";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Surface } from "@/components/ui/surface";
import { PermissionSwitchGroups } from "@/features/business/components/permission-switch-groups";
import { PermissionSwitchRow } from "@/features/business/components/permission-switch-row";
import { billingQueryOptions } from "@/features/org/api/billing";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import type { BusinessSettingsFormProps } from "@/lib/interfaces/business";

export function BusinessPermissionsSettings({ control, disabled }: BusinessSettingsFormProps) {
  const { t } = useTranslation();
  const { data: billing } = useQuery(billingQueryOptions(useActiveOrgId()));
  const showsDetailedPermissions = billing?.featureFlags?.employeeTitles === true;
  return (
    <SettingsSection
      title={t("settings.business.permissions.heading")}
      description={t("settings.business.permissions.description")}
    >
      <Controller
        control={control}
        name="permissions"
        render={({ field }) =>
          showsDetailedPermissions ? (
            <PermissionSwitchGroups permissions={field.value} disabled={disabled} onChange={field.onChange} />
          ) : (
            <Surface style={{ gap: SPACING.lg }}>
              {BUSINESS_BASIC_PERMISSION_KEYS.map((permission) => (
                <PermissionSwitchRow
                  key={permission}
                  isBasic
                  permission={permission}
                  permissions={field.value}
                  disabled={disabled}
                  onChange={field.onChange}
                />
              ))}
            </Surface>
          )
        }
      />
    </SettingsSection>
  );
}
