import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { CARD_ATTRIBUTE_CHIP_ICON_SIZE, CARD_ATTRIBUTE_CHIP_MIN_HEIGHT } from "@/lib/constants/cards";
import { CONTROL_RADIUS, SPACING } from "@/lib/constants/theme";
import { DISABLED_OPACITY, MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import type { CardAttributeChipProps } from "@/lib/interfaces/cards";

export function CardAttributeChip({
  label,
  accessibilityLabel,
  icon,
  disabled = false,
  accessibilityHint,
  onPress,
}: CardAttributeChipProps) {
  const colors = useTheme();
  const chipStyle = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: SPACING.xs,
    maxWidth: "100%" as const,
    minHeight: CARD_ATTRIBUTE_CHIP_MIN_HEIGHT,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: CONTROL_RADIUS,
    borderWidth: 1,
    borderColor: colors.border,
  };
  const content = (
    <>
      {icon ? <Icon name={icon} size={CARD_ATTRIBUTE_CHIP_ICON_SIZE} color={colors.foreground} /> : null}
      <AppText size="sm" weight="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
        {label}
      </AppText>
    </>
  );
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel} style={[chipStyle, { backgroundColor: colors.card }]}>
        {content}
      </View>
    );
  }
  const verticalSlop = Math.max(0, (MIN_TOUCH_TARGET - CARD_ATTRIBUTE_CHIP_MIN_HEIGHT) / 2);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={{ top: verticalSlop, bottom: verticalSlop }}
      onPress={onPress}
      style={({ pressed }) => [
        chipStyle,
        { backgroundColor: pressed ? colors.tonalPressed : colors.card, opacity: disabled ? DISABLED_OPACITY : 1 },
      ]}
    >
      {content}
      <Icon name="selector" size={CARD_ATTRIBUTE_CHIP_ICON_SIZE} color={colors.foregroundSecondary} />
    </Pressable>
  );
}
