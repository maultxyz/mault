import { BUSINESS_PERMISSION_GROUPS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Surface } from "@/components/ui/surface";
import { PermissionSwitchRow } from "@/features/business/components/permission-switch-row";
import { SPACING } from "@/lib/constants/theme";
import type { PermissionSwitchGroupsProps } from "@/lib/interfaces/business";

export function PermissionSwitchGroups({ permissions, disabled, onChange }: PermissionSwitchGroupsProps) {
  const { t } = useTranslation();
  return (
    <View style={{ gap: SPACING.lg }}>
      {BUSINESS_PERMISSION_GROUPS.map((group) => (
        <View key={group.stage} style={{ gap: SPACING.sm }}>
          <AppText size="sm" tone="secondary" accessibilityRole="header">
            {t(`business.stages.${group.stage}`)}
          </AppText>
          <Surface style={{ gap: SPACING.lg }}>
            {group.permissions.map((permission) => (
              <PermissionSwitchRow
                key={permission}
                permission={permission}
                permissions={permissions}
                disabled={disabled}
                onChange={onChange}
              />
            ))}
          </Surface>
        </View>
      ))}
    </View>
  );
}
