import { Switch } from "@/components/ui/switch";
import type { PermissionSwitchRowProps } from "@/lib/interfaces/business";
import { BUSINESS_PERMISSION_REQUIRES, isPermissionBlocked } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PermissionSwitchRow({
  permission,
  permissions,
  isBasic = false,
  disabled,
  onChange,
}: PermissionSwitchRowProps) {
  const { t } = useTranslation("business");
  const textKey = isBasic ? "settings.basicPermissions" : "settings.permissions";
  const label = t(`${textKey}.${permission}.label`);
  const requiredPermission = BUSINESS_PERMISSION_REQUIRES[permission];
  const isBlocked = isPermissionBlocked(permissions, permission);
  return (
    <label className="flex min-h-12 items-center justify-between gap-3 py-2.5 md:min-h-0 md:px-3 md:py-2">
      <span className="flex min-w-0 flex-col">
        <span className="text-sm">{label}</span>
        <span className="text-xs text-foreground/70">
          {isBlocked && requiredPermission && !disabled
            ? t("settings.permissions.requires", {
                permission: t(`settings.permissions.${requiredPermission}.label`),
              })
            : t(`${textKey}.${permission}.description`)}
        </span>
      </span>
      <Switch
        aria-label={label}
        checked={permissions[permission] && !isBlocked}
        disabled={disabled || isBlocked}
        onCheckedChange={(checked) => onChange({ ...permissions, [permission]: checked })}
      />
    </label>
  );
}
