import { useEffect } from "react";
import { AccessibilityInfo, Platform, Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { CONTROL_PADDING_HORIZONTAL, FIELD_RADIUS, SPACING } from "@/lib/constants/theme";
import { DISABLED_OPACITY, FIELD_OUTLINE_WIDTH, INPUT_HEIGHT } from "@/lib/constants/ui";
import type { SelectFieldProps } from "@/lib/interfaces/ui";

export function SelectField({ label, value, placeholder, accessibilityLabel, onPress, disabled = false, error }: SelectFieldProps) {
  const colors = useTheme();
  useEffect(() => {
    if (error && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(error);
  }, [error]);
  return (
    <View style={{ gap: SPACING.xs + 2, flexGrow: 1, flexShrink: 1, minWidth: 96 }}>
      {label ? (
        <AppText size="xs" weight="medium">
          {label}
        </AppText>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[label ?? accessibilityLabel, value ?? placeholder].filter(Boolean).join(": ")}
        accessibilityHint={error ?? undefined}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: INPUT_HEIGHT,
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.xs,
          paddingHorizontal: CONTROL_PADDING_HORIZONTAL,
          borderRadius: FIELD_RADIUS,
          borderCurve: "continuous",
          borderWidth: FIELD_OUTLINE_WIDTH,
          borderColor: error ? colors.destructive : "transparent",
          backgroundColor: pressed ? colors.tonalPressed : colors.inputBackground,
          opacity: disabled ? DISABLED_OPACITY : 1,
        })}
      >
        <AppText numberOfLines={1} tone={value ? "default" : "secondary"} style={{ flex: 1 }}>
          {value ?? placeholder}
        </AppText>
        <Icon name="expand" size={16} color={colors.foregroundSecondary} />
      </Pressable>
      {error ? (
        <AppText size="xs" accessibilityLiveRegion="polite" style={{ color: colors.destructiveForeground }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
