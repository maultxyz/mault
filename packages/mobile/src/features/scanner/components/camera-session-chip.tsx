import { Pressable } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { CHIP_MIN_HEIGHT, MIN_TOUCH_TARGET, PRESSED_OPACITY } from "@/lib/constants/ui";
import type { CameraSessionChipProps } from "@/lib/interfaces/scanner";

export function CameraSessionChip({ label, accessibilityLabel, onPress }: CameraSessionChipProps) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={{ top: (MIN_TOUCH_TARGET - CHIP_MIN_HEIGHT) / 2, bottom: (MIN_TOUCH_TARGET - CHIP_MIN_HEIGHT) / 2 }}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.xs,
        minHeight: CHIP_MIN_HEIGHT,
        paddingHorizontal: SPACING.md + 2,
        borderRadius: RADIUS.full,
        backgroundColor: colors.cameraScrim,
        opacity: pressed ? PRESSED_OPACITY : 1,
      })}
    >
      <AppText size="sm" weight="semibold" numberOfLines={1} style={{ color: colors.onCamera }}>
        {label}
      </AppText>
      <Icon name="selector" size={14} color={colors.onCamera} />
    </Pressable>
  );
}
