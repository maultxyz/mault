import { Pressable } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { CAMERA_CONTROL_SIZE } from "@/lib/constants/scanner";
import { CONTROL_RADIUS, SPACING } from "@/lib/constants/theme";
import { PRESSED_OPACITY } from "@/lib/constants/ui";
import type { ScanMarkChipProps } from "@/lib/interfaces/scanner";

export function ScanMarkChip({ label, accessibilityLabel, isSelected, onSelect }: ScanMarkChipProps) {
  const colors = useTheme();
  const textColor = isSelected ? colors.camera : colors.onCamera;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked: isSelected }}
      onPress={onSelect}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: SPACING.xs,
        minHeight: CAMERA_CONTROL_SIZE,
        minWidth: CAMERA_CONTROL_SIZE,
        paddingHorizontal: SPACING.md,
        borderRadius: CONTROL_RADIUS,
        backgroundColor: isSelected ? colors.onCamera : colors.onBrandSurface,
        opacity: pressed ? PRESSED_OPACITY : 1,
      })}
    >
      {isSelected ? <Icon name="check" size={16} color={textColor} /> : null}
      <AppText size="sm" weight="semibold" style={{ color: textColor }}>
        {label}
      </AppText>
    </Pressable>
  );
}
