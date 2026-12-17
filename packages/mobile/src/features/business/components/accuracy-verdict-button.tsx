import { Pressable } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { CONTROL_RADIUS, SPACING } from "@/lib/constants/theme";
import { BUTTON_HEIGHTS, DISABLED_OPACITY } from "@/lib/constants/ui";
import { playSelectionHaptic } from "@/lib/haptics";
import type { AccuracyVerdictButtonProps } from "@/lib/interfaces/business";

export function AccuracyVerdictButton({ label, icon, isWrongVerdict, selected, disabled, onPress }: AccuracyVerdictButtonProps) {
  const colors = useTheme();
  const selectedBackground = isWrongVerdict ? colors.destructive : colors.primary;
  const selectedForeground = isWrongVerdict ? colors.onDestructive : colors.primaryForeground;
  const foreground = selected ? selectedForeground : colors.foreground;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={() => {
        playSelectionHaptic();
        onPress();
      }}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: BUTTON_HEIGHTS.lg,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: SPACING.xs + 2,
        paddingHorizontal: SPACING.lg,
        borderRadius: CONTROL_RADIUS,
        opacity: disabled ? DISABLED_OPACITY : 1,
        backgroundColor: selected ? selectedBackground : pressed ? colors.tonalPressed : colors.tonal,
      })}
    >
      <Icon name={selected ? "success" : icon} size={16} color={foreground} />
      <AppText size="base" weight="semibold" numberOfLines={1} style={{ color: foreground }}>
        {label}
      </AppText>
    </Pressable>
  );
}
