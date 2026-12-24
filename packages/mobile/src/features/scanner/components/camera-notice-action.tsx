import { Pressable } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { useTheme } from "@/hooks/use-theme";
import { CAMERA_CONTROL_SIZE } from "@/lib/constants/scanner";
import { CONTROL_RADIUS, SPACING } from "@/lib/constants/theme";
import { DISABLED_OPACITY, PRESSED_OPACITY } from "@/lib/constants/ui";
import type { CameraNoticeActionProps } from "@/lib/interfaces/scanner";

export function CameraNoticeAction({ label, accessibilityHint, disabled = false, isExpanded, onPress }: CameraNoticeActionProps) {
  const colors = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, expanded: isExpanded }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: CAMERA_CONTROL_SIZE,
        minWidth: CAMERA_CONTROL_SIZE,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: SPACING.md,
        borderRadius: CONTROL_RADIUS,
        backgroundColor: colors.onBrandSurface,
        opacity: disabled ? DISABLED_OPACITY : pressed ? PRESSED_OPACITY : 1,
      })}
    >
      <AppText size="sm" weight="semibold" style={{ color: colors.onCamera }}>
        {label}
      </AppText>
    </Pressable>
  );
}
