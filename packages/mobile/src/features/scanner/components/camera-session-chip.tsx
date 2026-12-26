import { Pressable } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { CAMERA_SESSION_CHIP_HEIGHT, CAMERA_SESSION_CHIP_HIT_SLOP } from "@/lib/constants/scanner";
import { PRESSED_OPACITY } from "@/lib/constants/ui";
import type { CameraSessionChipProps } from "@/lib/interfaces/scanner";

export function CameraSessionChip({ label, accessibilityLabel, icon, onPress }: CameraSessionChipProps) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={{ top: CAMERA_SESSION_CHIP_HIT_SLOP, bottom: CAMERA_SESSION_CHIP_HIT_SLOP }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.xs,
        minHeight: CAMERA_SESSION_CHIP_HEIGHT,
        paddingHorizontal: SPACING.md,
        borderRadius: RADIUS.full,
        backgroundColor: colors.cameraScrim,
        opacity: pressed ? PRESSED_OPACITY : 1,
      })}
    >
      {icon ? <Icon name={icon} size={14} color={colors.onCamera} /> : null}
      <AppText size="2xs" weight="semibold" numberOfLines={1} style={{ color: colors.onCamera }}>
        {label}
      </AppText>
      <Icon name="selector" size={12} color={colors.onCamera} />
    </Pressable>
  );
}
