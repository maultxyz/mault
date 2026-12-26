import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { formatDateTime } from "@/lib/dates";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import type { AutoRepriceAlertProps } from "@/lib/interfaces/business";

export function AutoRepriceAlert({ alert, onOpenPriceChanges }: AutoRepriceAlertProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  if (!alert) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText size="sm" weight="semibold" accessibilityRole="header">
        {t("business.autoRepriceAlert.trayHeading")}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t("business.autoRepriceAlert.trayReview")}
        onPress={onOpenPriceChanges}
        style={{
          flexDirection: "row",
          gap: SPACING.sm,
          padding: SPACING.lg,
          borderRadius: SURFACE_RADIUS,
          borderCurve: "continuous",
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Icon name="tag" size={18} color={colors.infoForeground} />
        <View style={{ flex: 1, gap: SPACING.xs }}>
          <AppText size="sm">
            {t("business.autoRepriceAlert.trayMessage", { count: alert.changedCount })}
          </AppText>
          <AppText size="xs" tone="secondary">
            {formatDateTime(alert.repricedAt, i18n.language)}
          </AppText>
          <AppText size="xs" weight="semibold" tone="primary">
            {t("business.autoRepriceAlert.trayReview")}
          </AppText>
        </View>
      </Pressable>
    </View>
  );
}
