import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { SCAN_SAVE_STATE_ICONS } from "@/lib/constants/scanner";
import { SPACING } from "@/lib/constants/theme";
import type { ScanSaveStateLineProps } from "@/lib/interfaces/scanner";

export function ScanSaveStateLine({ entry }: ScanSaveStateLineProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const iconColor =
    entry.saveState === "saved"
      ? colors.success
      : entry.saveState === "failed"
        ? colors.destructive
        : entry.saveState === "queued"
          ? colors.warning
          : colors.onCamera;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
      <Icon name={SCAN_SAVE_STATE_ICONS[entry.saveState]} size={14} color={iconColor} />
      <AppText size="xs" weight="medium" numberOfLines={1} style={{ color: colors.onCamera }}>
        {t(`scan.panel.saveState.${entry.saveState}`)}
      </AppText>
    </View>
  );
}
