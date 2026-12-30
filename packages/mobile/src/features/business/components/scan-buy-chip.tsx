import { bulkJobLabel, bulkJobPercent } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { CAMERA_CONTROL_SIZE } from "@/lib/constants/scanner";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { DISABLED_OPACITY, MIN_TOUCH_TARGET, PRESSED_OPACITY } from "@/lib/constants/ui";
import type { ScanBuyChipProps } from "@/lib/interfaces/business";

export function ScanBuyChip({ buy, onPress, onCancel, isCancelling = false }: ScanBuyChipProps) {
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
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        maxWidth: "100%",
        minHeight: CAMERA_CONTROL_SIZE,
        borderRadius: RADIUS.lg,
        backgroundColor: colors.cameraScrim,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, offerText].filter(Boolean).join(", ")}
        accessibilityHint={t("scan.buy.chipHint")}
        onPress={onPress}
        style={({ pressed }) => ({
          flexShrink: 1,
          flexDirection: "row",
          alignItems: "center",
          minHeight: CAMERA_CONTROL_SIZE,
          gap: SPACING.sm,
          paddingLeft: SPACING.md,
          paddingRight: onCancel ? SPACING.xs : SPACING.md,
          paddingVertical: SPACING.xs,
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
      {onCancel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("business.intake.cancelLot")}
          accessibilityState={{ disabled: isCancelling }}
          disabled={isCancelling}
          onPress={onCancel}
          style={({ pressed }) => ({
            minWidth: MIN_TOUCH_TARGET,
            minHeight: MIN_TOUCH_TARGET,
            alignItems: "center",
            justifyContent: "center",
            opacity: isCancelling ? DISABLED_OPACITY : pressed ? PRESSED_OPACITY : 1,
          })}
        >
          <Icon name="close" size={18} color={colors.onCamera} />
        </Pressable>
      ) : null}
    </View>
  );
}
