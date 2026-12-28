import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { CONTROL_RADIUS, RADIUS, SPACING } from "@/lib/constants/theme";
import { CHIP_MIN_HEIGHT, MIN_TOUCH_TARGET, PRESSED_OPACITY } from "@/lib/constants/ui";
import { playSelectionHaptic } from "@/lib/haptics";
import type { FilterChipProps } from "@/lib/interfaces/collections";

export function FilterChip({ label, accessibilityLabel, selected, selectionRole = "checkbox", swatch, tone, icon, onPress }: FilterChipProps) {
  const colors = useTheme();
  const toneColors =
    tone === "info"
      ? { background: colors.infoMuted, foreground: colors.infoForeground }
      : tone === "warning"
        ? { background: colors.warningMuted, foreground: colors.warningForeground }
        : null;
  const foreground = toneColors?.foreground ?? (selected ? colors.primaryText : colors.foreground);
  return (
    <Pressable
      accessibilityRole={selectionRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selectionRole === "button" ? { selected } : { checked: selected }}
      hitSlop={{ top: (MIN_TOUCH_TARGET - CHIP_MIN_HEIGHT) / 2, bottom: (MIN_TOUCH_TARGET - CHIP_MIN_HEIGHT) / 2 }}
      onPress={() => {
        playSelectionHaptic();
        onPress();
      }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minHeight: CHIP_MIN_HEIGHT,
        paddingVertical: SPACING.xs,
        paddingHorizontal: SPACING.md + 2,
        borderRadius: CONTROL_RADIUS,
        backgroundColor:
          toneColors?.background ?? (selected ? colors.primarySelected : pressed ? colors.tonalPressed : colors.tonal),
        opacity: toneColors && pressed ? PRESSED_OPACITY : 1,
      })}
    >
      {swatch ? (
        <View
          style={{ width: 10, height: 10, borderRadius: RADIUS.full, borderWidth: 1, borderColor: colors.border, backgroundColor: swatch }}
        />
      ) : null}
      {icon ? <Icon name={icon} size={14} color={foreground} /> : null}
      <AppText size="sm" weight="medium" style={{ color: foreground }}>
        {label}
      </AppText>
    </Pressable>
  );
}
