import { PermissionSwitchRow } from "@/features/business/components/permission-switch-row";
import type { PermissionSwitchGroupsProps } from "@/lib/interfaces/business";
import { BUSINESS_PERMISSION_GROUPS } from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function PermissionSwitchGroups({ permissions, disabled, onChange }: PermissionSwitchGroupsProps) {
  const { t } = useTranslation("business");
  const headingIdPrefix = useId();
  return (
    <div className="flex flex-col gap-4 md:gap-3">
      {BUSINESS_PERMISSION_GROUPS.map((group) => {
        const headingId = `${headingIdPrefix}-${group.stage}`;
        return (
          <div key={group.stage} role="group" aria-labelledby={headingId}>
            <p id={headingId} className="border-b pb-1.5 text-xs font-medium text-foreground/70 md:px-3">
              {t(`stages.${group.stage}`)}
            </p>
            <div className="divide-y divide-border">
              {group.permissions.map((permission) => (
                <PermissionSwitchRow
                  key={permission}
                  permission={permission}
                  permissions={permissions}
                  disabled={disabled}
                  onChange={onChange}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
