import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Platform, Pressable, TextInput, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { useTheme } from "@/hooks/use-theme";
import { CONTROL_PADDING_HORIZONTAL, FIELD_RADIUS, FONT_FAMILY, FONT_SIZE, SPACING } from "@/lib/constants/theme";
import { FIELD_OUTLINE_WIDTH, INPUT_HEIGHT, MIN_TOUCH_TARGET, MULTILINE_INPUT_MIN_HEIGHT } from "@/lib/constants/ui";
import type { TextFieldProps } from "@/lib/interfaces/ui";

export function TextField({ label, error, autoComplete, multiline, prefix, secureTextEntry, inputRef, ...props }: TextFieldProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const [isSecureTextRevealed, setIsSecureTextRevealed] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  useEffect(() => {
    if (error && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(error);
  }, [error]);
  const isInsideRow = !!prefix || !!secureTextEntry;
  const boxStyle = {
    ...(multiline
      ? { minHeight: MULTILINE_INPUT_MIN_HEIGHT, paddingVertical: SPACING.sm }
      : { minHeight: INPUT_HEIGHT }),
    borderRadius: FIELD_RADIUS,
    borderCurve: "continuous" as const,
    borderWidth: FIELD_OUTLINE_WIDTH,
    borderColor: error ? colors.destructive : isFocused ? colors.primary : "transparent",
    backgroundColor: colors.inputBackground,
    paddingHorizontal: CONTROL_PADDING_HORIZONTAL,
  };
  const textStyle = {
    color: colors.foreground,
    fontSize: FONT_SIZE.base,
    fontFamily: FONT_FAMILY.regular,
  };
  const input = (
    <TextInput
      {...props}
      ref={inputRef}
      onFocus={(event) => {
        setIsFocused(true);
        props.onFocus?.(event);
      }}
      onBlur={(event) => {
        setIsFocused(false);
        props.onBlur?.(event);
      }}
      accessibilityLabel={label}
      accessibilityHint={error}
      autoComplete={autoComplete}
      multiline={multiline}
      secureTextEntry={secureTextEntry && !isSecureTextRevealed}
      placeholderTextColor={colors.mutedForeground}
      style={
        isInsideRow
          ? { ...textStyle, flex: 1, minHeight: INPUT_HEIGHT - FIELD_OUTLINE_WIDTH * 2 }
          : { ...boxStyle, ...textStyle, ...(multiline ? { textAlignVertical: "top" as const } : null) }
      }
    />
  );
  const revealActionLabel = isSecureTextRevealed ? t("common.hide") : t("common.show");
  return (
    <View style={{ gap: SPACING.xs + 2 }}>
      <AppText size="xs" weight="medium">
        {label}
      </AppText>
      {isInsideRow ? (
        <View
          style={{
            ...boxStyle,
            flexDirection: "row",
            alignItems: "center",
            gap: 2,
            ...(secureTextEntry ? { paddingRight: 0 } : null),
          }}
        >
          {prefix ? (
            <AppText size="base" tone="secondary" importantForAccessibility="no" accessibilityElementsHidden>
              {prefix}
            </AppText>
          ) : null}
          {input}
          {secureTextEntry ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${revealActionLabel}: ${label}`}
              accessibilityState={{ expanded: isSecureTextRevealed }}
              onPress={() => setIsSecureTextRevealed((isRevealed) => !isRevealed)}
              style={({ pressed }) => ({
                minWidth: MIN_TOUCH_TARGET,
                minHeight: MIN_TOUCH_TARGET,
                paddingHorizontal: CONTROL_PADDING_HORIZONTAL,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <AppText size="sm" weight="medium" tone="primary">
                {revealActionLabel}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : (
        input
      )}
      {error ? (
        <AppText size="xs" accessibilityLiveRegion="polite" style={{ color: colors.destructiveForeground }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
