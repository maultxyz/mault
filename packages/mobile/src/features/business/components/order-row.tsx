import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Pill } from "@/components/ui/pill";
import { SwipeRowActions } from "@/components/ui/swipe-row-actions";
import { ProgressBar } from "@/components/ui/progress-bar";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { BUSINESS_STATUS_TONES } from "@/lib/constants/business";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { LIST_ROW_MIN_HEIGHT } from "@/lib/constants/ui";
import type { OrderRowProps } from "@/lib/interfaces/business";
import { longPressProps } from "@/lib/long-press";

export function OrderRow({ order, onPress, onPressIn, onCancel }: OrderRowProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const { format } = usePricing();
  const isOpen = order.status === "open";
  const date = new Date(order.createdAt).toLocaleDateString(i18n.language, { dateStyle: "medium" });
  const status = t(`business.status.${order.status}`);
  const value = order.revenue == null ? null : format(order.revenue);
  const progress = isOpen
    ? order.allocated < order.quantity
      ? t("business.picks.rowProgress", { picked: order.picked, quantity: order.quantity, allocated: order.allocated })
      : t("business.picks.rowPicked", { picked: order.picked, quantity: order.quantity })
    : t("business.picks.rowCards", { count: order.quantity });
  const assignee =
    isOpen && order.assignedToUserId !== undefined
      ? order.assignedToName
        ? t("business.picks.assignment.rowAssignee", { name: order.assignedToName })
        : t("business.picks.assignment.rowUnassigned")
      : null;
  const details = [progress, date].join(" · ");

  return (
    <SwipeRowActions
      moreAction={onCancel ? { label: t("business.order.cancelConfirm"), onPress: onCancel } : undefined}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[order.name, status, value, details, assignee].filter(Boolean).join(", ")}
        accessibilityHint={t("business.picks.openHint")}
        onPress={onPress}
        onPressIn={onPressIn}
        {...longPressProps(onCancel, t("business.order.cancelConfirm"))}
        style={({ pressed }) => ({
          minHeight: LIST_ROW_MIN_HEIGHT,
          paddingHorizontal: SCREEN_GUTTER,
          paddingVertical: SPACING.sm + SPACING.xs,
          gap: SPACING.xs,
          backgroundColor: pressed ? colors.tonal : "transparent",
        })}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <AppText weight="medium" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
            {order.name}
          </AppText>
          {value ? (
            <AppText weight="semibold" numberOfLines={1} style={{ flexShrink: 0 }}>
              {value}
            </AppText>
          ) : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <AppText size="xs" tone="secondary" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
            {details}
          </AppText>
          <Pill label={status} tone={BUSINESS_STATUS_TONES[order.status]} />
        </View>
        {isOpen && order.quantity > 0 ? (
          <View style={{ flexDirection: "row", paddingTop: SPACING.xs }}>
            <ProgressBar fraction={order.picked / order.quantity} />
          </View>
        ) : null}
        {assignee ? (
          <AppText size="xs" tone="secondary" numberOfLines={1}>
            {assignee}
          </AppText>
        ) : null}
      </Pressable>
    </SwipeRowActions>
  );
}
