import {
  Button as SwiftUIButton,
  HStack,
  Host,
  Image,
  Text as SwiftUIText,
} from "@expo/ui/swift-ui";
import {
  accessibilityHint as accessibilityHintModifier,
  accessibilityLabel as accessibilityLabelModifier,
  buttonBorderShape,
  buttonStyle,
  controlSize,
  disabled as disabledModifier,
  foregroundStyle,
  font,
  frame,
  lineLimit,
  opacity,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { LoadingLogo } from "@/components/ui/loading-logo";
import { useNativeColorScheme } from "@/hooks/use-native-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import { IOS_SYMBOLS } from "@/lib/constants/ios-symbols";
import { SPACING } from "@/lib/constants/theme";
import {
  BUTTON_HEIGHTS,
  BUTTON_PADDING_HORIZONTAL,
  IOS_BUTTON_CONTROL_SIZES,
  IOS_BUTTON_ICON_SIZE,
  IOS_BUTTON_LABEL_FONT_SIZES,
  IOS_BUTTON_LABEL_MIN_HEIGHTS,
  IOS_BUTTON_STYLES,
} from "@/lib/constants/ui";
import type { ButtonProps } from "@/lib/interfaces/ui";

export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  iconOnly = false,
  loading = false,
  disabled = false,
  size = "md",
  style,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const colors = useTheme();
  const colorScheme = useNativeColorScheme();
  const appearance = {
    primary: { tintColor: colors.primary, foregroundColor: colors.primaryForeground },
    secondary: { tintColor: colors.foreground, foregroundColor: colors.foreground },
    destructive: { tintColor: colors.destructive, foregroundColor: colors.onDestructive },
    ghost: { tintColor: colors.primaryText, foregroundColor: colors.foreground },
    apple: { tintColor: colors.appleSignIn, foregroundColor: colors.onAppleSignIn },
  }[variant];
  const inactive = disabled || loading;
  const labelColor = disabled && !loading ? colors.foregroundSecondary : appearance.foregroundColor;
  const hasLeadingGlyph = loading || !!icon;
  const [nativeContentHeight, setNativeContentHeight] = useState(0);

  return (
    <View
      style={[
        {
          minHeight: Math.max(BUTTON_HEIGHTS[size], nativeContentHeight),
          paddingHorizontal: BUTTON_PADDING_HORIZONTAL[size],
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: SPACING.xs + 2,
        },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs + 2, opacity: 0, flexShrink: 1 }}
      >
        {hasLeadingGlyph ? <View style={{ width: IOS_BUTTON_ICON_SIZE, height: IOS_BUTTON_ICON_SIZE }} /> : null}
        {iconOnly ? null : (
          <Text numberOfLines={1} style={{ fontSize: IOS_BUTTON_LABEL_FONT_SIZES[size], fontWeight: "600" }}>
            {label}
          </Text>
        )}
      </View>
      <Host
        colorScheme={colorScheme}
        ignoreSafeArea="all"
        alignment="center"
        style={StyleSheet.absoluteFill}
        onLayoutContent={({ nativeEvent }) =>
          setNativeContentHeight(Math.ceil(nativeEvent.height))
        }
      >
        <SwiftUIButton
          role={variant === "destructive" ? "destructive" : "default"}
          onPress={inactive ? undefined : onPress}
          modifiers={[
            buttonStyle(IOS_BUTTON_STYLES[variant]),
            buttonBorderShape("capsule"),
            controlSize(IOS_BUTTON_CONTROL_SIZES[size]),
            tint(appearance.tintColor),
            disabledModifier(inactive),
            accessibilityLabelModifier(accessibilityLabel ?? label),
            ...(accessibilityHint ? [accessibilityHintModifier(accessibilityHint)] : []),
          ]}
        >
          <HStack
            spacing={SPACING.xs + 2}
            modifiers={[
              font({ size: IOS_BUTTON_LABEL_FONT_SIZES[size], weight: "semibold" }),
              frame({ maxWidth: Number.POSITIVE_INFINITY, minHeight: IOS_BUTTON_LABEL_MIN_HEIGHTS[size] }),
              foregroundStyle(labelColor),
            ]}
          >
            {loading ? (
              <Image systemName={IOS_SYMBOLS[icon ?? "refresh"]} size={IOS_BUTTON_ICON_SIZE} modifiers={[opacity(0)]} />
            ) : icon ? (
              <Image systemName={IOS_SYMBOLS[icon]} size={IOS_BUTTON_ICON_SIZE} />
            ) : (
              <></>
            )}
            {iconOnly ? <></> : <SwiftUIText modifiers={[lineLimit(1)]}>{label}</SwiftUIText>}
          </HStack>
        </SwiftUIButton>
      </Host>
      {loading ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            StyleSheet.absoluteFill,
            {
              paddingHorizontal: BUTTON_PADDING_HORIZONTAL[size],
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: SPACING.xs + 2,
            },
          ]}
        >
          <LoadingLogo size={IOS_BUTTON_ICON_SIZE} color={appearance.foregroundColor} />
          {iconOnly ? null : (
            <Text numberOfLines={1} style={{ fontSize: IOS_BUTTON_LABEL_FONT_SIZES[size], fontWeight: "600", opacity: 0 }}>
              {label}
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
}
