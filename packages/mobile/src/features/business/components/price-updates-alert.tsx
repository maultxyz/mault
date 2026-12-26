import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import type { PriceUpdatesAlertProps } from "@/lib/interfaces/business";

export function PriceUpdatesAlert({ cardCount, onOpenPriceUpdates }: PriceUpdatesAlertProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  if (cardCount === 0) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText size="sm" weight="semibold" accessibilityRole="header">
        {t("business.priceUpdatesAlert.trayHeading")}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t("business.priceUpdatesAlert.trayReview")}
        onPress={onOpenPriceUpdates}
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
        <Icon name="refresh" size={18} color={colors.warningForeground} />
        <View style={{ flex: 1, gap: SPACING.xs }}>
          <AppText size="sm">{t("business.priceUpdatesAlert.trayMessage", { count: cardCount })}</AppText>
          <AppText size="xs" weight="semibold" tone="primary">
            {t("business.priceUpdatesAlert.trayReview")}
          </AppText>
        </View>
      </Pressable>
    </View>
  );
}
