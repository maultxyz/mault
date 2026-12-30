import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { CAMERA_CONTROL_SIZE } from "@/lib/constants/scanner";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { PRESSED_OPACITY } from "@/lib/constants/ui";
import type { ScanSessionBarProps } from "@/lib/interfaces/scanner";

export function ScanSessionBar({ summary, waitingToUploadCount, formattedValue, isPile = false, onPress }: ScanSessionBarProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const countText = isPile
    ? t("scanPile.barCards", { count: summary.count })
    : t("scan.sessionBar.cards", { count: summary.count });
  const waitingText =
    waitingToUploadCount > 0 ? t("scan.sessionBar.waiting", { count: waitingToUploadCount }) : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[isPile ? t("scanPile.title") : t("scan.sessionScans.title"), countText, formattedValue, waitingText]
        .filter(Boolean)
        .join(", ")}
      accessibilityHint={isPile ? t("scanPile.openHint") : t("scan.sessionBar.openHint")}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: CAMERA_CONTROL_SIZE,
        maxWidth: "100%",
        justifyContent: "center",
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
        borderRadius: RADIUS.lg,
        backgroundColor: colors.cameraScrim,
        opacity: pressed ? PRESSED_OPACITY : 1,
      })}
    >
      <AppText size="sm" weight="semibold" numberOfLines={1} style={{ color: colors.onCamera, fontVariant: ["tabular-nums"] }}>
        {countText}
      </AppText>
      {formattedValue ? (
        <AppText size="xs" weight="medium" style={{ color: colors.onCamera, fontVariant: ["tabular-nums"] }}>
          {formattedValue}
        </AppText>
      ) : null}
      {waitingText ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          <Icon name="offline" size={12} color={colors.warning} />
          <AppText size="2xs" weight="medium" numberOfLines={1} style={{ color: colors.onCamera }}>
            {waitingText}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}
