import { bulkJobLabel, bulkJobPercent } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { CAMERA_CONTROL_SIZE } from "@/lib/constants/scanner";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { PRESSED_OPACITY } from "@/lib/constants/ui";
import type { ScanBuyChipProps } from "@/lib/interfaces/business";

export function ScanBuyChip({ buy, onPress }: ScanBuyChipProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const { format } = usePricing();
  const title = t("scan.buy.chipTitle", { name: buy.customerName, count: buy.cardCount });
  const offerText = buy.bulkJob
    ? buy.bulkJob.hasFailed
      ? t("bulkJobs.stopped")
      : t(`bulkJobs.status.${bulkJobLabel(buy.bulkJob)}`, { percent: bulkJobPercent(buy.bulkJob) })
    : buy.sourceType === "opened"
      ? buy.marketTotal != null
        ? t("scan.buy.chipMarket", { amount: format(buy.marketTotal) })
        : null
      : [
          buy.cashOffer != null ? t("scan.buy.chipCash", { amount: format(buy.cashOffer) }) : null,
          buy.creditOffer != null ? t("scan.buy.chipCredit", { amount: format(buy.creditOffer) }) : null,
        ]
          .filter(Boolean)
          .join(" · ") || null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, offerText].filter(Boolean).join(", ")}
      accessibilityHint={t("scan.buy.chipHint")}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        maxWidth: "100%",
        minHeight: CAMERA_CONTROL_SIZE,
        gap: SPACING.sm,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
        borderRadius: RADIUS.md,
        backgroundColor: colors.cameraScrim,
        opacity: pressed ? PRESSED_OPACITY : 1,
      })}
    >
      <Icon name="coins" size={18} color={colors.onCamera} />
      <View style={{ flexShrink: 1, minWidth: 0 }}>
        <AppText size="xs" weight="medium" numberOfLines={1} style={{ color: colors.onCamera }}>
          {title}
        </AppText>
        {offerText ? (
          <AppText size="base" weight="semibold" numberOfLines={1} style={{ color: colors.onCamera, fontVariant: ["tabular-nums"] }}>
            {offerText}
          </AppText>
        ) : null}
      </View>
      <Icon name="chevron" size={14} color={colors.onCamera} />
    </Pressable>
  );
}
