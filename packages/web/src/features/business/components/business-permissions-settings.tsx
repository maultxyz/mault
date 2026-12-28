import { PermissionSwitchGroups } from "@/features/business/components/permission-switch-groups";
import { PermissionSwitchRow } from "@/features/business/components/permission-switch-row";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { BusinessPermissionsSettingsProps } from "@/lib/interfaces/business";
import { BUSINESS_BASIC_PERMISSION_KEYS } from "@magic-vault/shared";
import { Controller } from "react-hook-form";

export function BusinessPermissionsSettings({
  control,
  disabled,
}: BusinessPermissionsSettingsProps) {
  const showsDetailedPermissions = useFeatureFlag("employeeTitles");
  return (
    <Controller
      control={control}
      name="permissions"
      render={({ field }) =>
        showsDetailedPermissions ? (
          <PermissionSwitchGroups permissions={field.value} disabled={disabled} onChange={field.onChange} />
        ) : (
          <div className="divide-y divide-border">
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
          </div>
        )
      }
    />
  );
}
