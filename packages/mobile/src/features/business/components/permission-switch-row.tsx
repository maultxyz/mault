import { BUSINESS_PERMISSION_REQUIRES, isPermissionBlocked } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { SwitchRow } from "@/components/ui/switch-row";
import type { PermissionSwitchRowProps } from "@/lib/interfaces/business";

export function PermissionSwitchRow({
  permission,
  permissions,
  isBasic = false,
  disabled,
  onChange,
}: PermissionSwitchRowProps) {
  const { t } = useTranslation();
  const textKey = isBasic ? "settings.business.basicPermissions" : "settings.business.permissions";
  const requiredPermission = BUSINESS_PERMISSION_REQUIRES[permission];
  const isBlocked = isPermissionBlocked(permissions, permission);
  return (
    <SwitchRow
      title={t(`${textKey}.${permission}.label`)}
      description={
        isBlocked && requiredPermission && !disabled
          ? t("settings.business.permissions.requires", {
              permission: t(`settings.business.permissions.${requiredPermission}.label`),
            })
          : t(`${textKey}.${permission}.description`)
      }
      value={permissions[permission] && !isBlocked}
      disabled={disabled || isBlocked}
      onValueChange={(isOn) => onChange({ ...permissions, [permission]: isOn })}
    />
  );
}
