import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { SwipeRowActions } from "@/components/ui/swipe-row-actions";
import { longPressProps } from "@/lib/long-press";
import { useTheme } from "@/hooks/use-theme";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { DISABLED_OPACITY, LIST_ROW_GLYPH_SIZE, LIST_ROW_GLYPH_SLOT_WIDTH, LIST_ROW_MIN_HEIGHT } from "@/lib/constants/ui";
import type { ListRowProps } from "@/lib/interfaces/ui";

export function ListRow({
  title,
  titleNumberOfLines = 1,
  titleIcon,
  subtitle,
  icon,
  leading,
  value,
  valueAccessibilityLabel,
  tone = "default",
  right,
  rightIsInteractive = false,
  onPress,
  onPressIn,
  onLongPress,
  longPressLabel,
  disabled = false,
  selected,
  subtitleNumberOfLines = 2,
  swipeDestructiveAction,
  accessibilityHint,
  checked,
  actionLabel,
  actionTone = "primary",
}: ListRowProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const destructive = tone === "destructive";
  const longPressHandlers = longPressProps(onLongPress, longPressLabel);
  const [isPressed, setIsPressed] = useState(false);
  const interactiveRight = rightIsInteractive && right ? right : null;
  const pressable = (
    <Pressable
      accessibilityRole={checked != null ? "checkbox" : onPress ? "button" : undefined}
      accessibilityHint={accessibilityHint ?? actionLabel}
      accessibilityLabel={
        titleIcon
          ? [title, titleIcon.accessibilityLabel, subtitle, valueAccessibilityLabel ?? value].filter(Boolean).join(", ")
          : undefined
      }
      accessibilityState={{ disabled, selected: selected ?? undefined, checked }}
      disabled={(!onPress && !onLongPress) || disabled}
      onPress={onPress}
      onPressIn={() => {
        setIsPressed(true);
        onPressIn?.();
      }}
      onPressOut={() => setIsPressed(false)}
      {...longPressHandlers}
      style={{
        flex: 1,
        minWidth: 0,
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.md,
        minHeight: LIST_ROW_MIN_HEIGHT,
        paddingLeft: SCREEN_GUTTER,
        paddingRight: interactiveRight ? 0 : SCREEN_GUTTER,
        paddingVertical: SPACING.sm,
      }}
    >
      {leading ?? (icon ? (
        <View style={{ width: LIST_ROW_GLYPH_SLOT_WIDTH, alignItems: "center" }}>
          <Icon name={icon} size={LIST_ROW_GLYPH_SIZE} color={destructive ? colors.destructiveForeground : colors.foreground} />
        </View>
      ) : null)}
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          <AppText
            weight="medium"
            numberOfLines={titleNumberOfLines}
            style={[{ flexShrink: 1 }, destructive ? { color: colors.destructiveForeground } : selected ? { color: colors.primaryText } : undefined]}
          >
            {title}
          </AppText>
          {titleIcon ? <Icon name={titleIcon.name} size={14} color={colors.foregroundSecondary} /> : null}
        </View>
        {subtitle ? (
          <AppText size="xs" tone="secondary" numberOfLines={subtitleNumberOfLines}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText
          tone="secondary"
          numberOfLines={1}
          accessibilityLabel={valueAccessibilityLabel}
          style={{ flexShrink: 0, maxWidth: "50%" }}
        >
          {value}
        </AppText>
      ) : null}
      {interactiveRight ? null : right}
      {selected ? <Icon name="check" size={16} color={colors.primaryText} /> : null}
      {actionLabel ? (
        <AppText
          size="sm"
          weight="semibold"
          numberOfLines={1}
          importantForAccessibility="no"
          accessibilityElementsHidden
          style={{ flexShrink: 0, color: actionTone === "destructive" ? colors.destructiveForeground : colors.primaryText }}
        >
          {actionLabel}
        </AppText>
      ) : null}
      {onPress && !actionLabel && selected == null && !right && !destructive ? (
        <Icon name="chevron" size={16} color={colors.foregroundSecondary} />
      ) : null}
    </Pressable>
  );
  const row = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.md,
        paddingRight: interactiveRight ? SCREEN_GUTTER : 0,
        backgroundColor: selected ? colors.primarySelected : isPressed ? colors.tonal : "transparent",
        opacity: disabled ? DISABLED_OPACITY : 1,
      }}
    >
      {pressable}
      {interactiveRight}
    </View>
  );
  if (disabled) return row;
  return (
    <SwipeRowActions
      moreAction={onLongPress ? { label: longPressLabel ?? t("listRow.moreActions"), onPress: onLongPress } : undefined}
      destructiveAction={swipeDestructiveAction}
    >
      {row}
    </SwipeRowActions>
  );
}
