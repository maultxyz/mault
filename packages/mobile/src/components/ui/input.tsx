import { TextInput } from "react-native";
import { useTheme } from "@/hooks/use-theme";
import { CONTROL_PADDING_HORIZONTAL, FIELD_RADIUS, FONT_FAMILY, FONT_SIZE } from "@/lib/constants/theme";
import { DISABLED_OPACITY, INPUT_HEIGHT } from "@/lib/constants/ui";
import type { InputProps } from "@/lib/interfaces/ui";

export function Input({ editable = true, compact = false, ...props }: InputProps) {
  const colors = useTheme();
  return (
    <TextInput
      {...props}
      editable={editable}
      placeholderTextColor={colors.mutedForeground}
      autoCapitalize="none"
      autoCorrect={false}
      style={{
        flexGrow: compact ? 0 : 1,
        flexShrink: compact ? 0 : 1,
        minWidth: 96,
        width: compact ? 96 : undefined,
        textAlign: compact ? "right" : "left",
        minHeight: INPUT_HEIGHT,
        borderRadius: FIELD_RADIUS,
        borderCurve: "continuous",
        backgroundColor: colors.inputBackground,
        color: colors.foreground,
        paddingHorizontal: CONTROL_PADDING_HORIZONTAL,
        paddingVertical: 0,
        fontSize: FONT_SIZE.base,
        fontFamily: FONT_FAMILY.regular,
        opacity: editable ? 1 : DISABLED_OPACITY,
      }}
    />
  );
}
