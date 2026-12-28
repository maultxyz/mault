import { Platform, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/app-text";
import { InputRevealingScrollView } from "@/components/ui/input-revealing-scroll-view";
import { useKeyboardHeight } from "@/hooks/use-keyboard-height";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { SHEET_HEADER_SIDE_MIN_WIDTH, SHEET_KEYBOARD_TOP_MARGIN, SHEET_MAX_HEIGHT_RATIO } from "@/lib/constants/ui";
import type { SheetContentLayoutProps, SheetContentProps } from "@/lib/interfaces/ui";

export function SheetContent({
  title,
  description,
  headerLeading,
  headerAction,
  footer,
  scrollable = true,
  maxHeightRatio = SHEET_MAX_HEIGHT_RATIO,
  contentContainerStyle,
  refreshControl,
  children,
  topPadding,
  dragHandleHeight = 0,
  contentWidth,
}: SheetContentProps & SheetContentLayoutProps) {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const restingMaxHeight = windowHeight * maxHeightRatio;
  const navigationBarHeight = Platform.OS === "android" ? insets.bottom : 0;
  const heightAboveKeyboard =
    windowHeight - keyboardHeight - navigationBarHeight - insets.top - dragHandleHeight - SHEET_KEYBOARD_TOP_MARGIN;
  const maxHeight = keyboardHeight > 0 ? Math.min(restingMaxHeight, heightAboveKeyboard) : restingMaxHeight;
  const sideMinWidth = headerLeading || headerAction ? SHEET_HEADER_SIDE_MIN_WIDTH : 0;
  return (
    <View style={{ width: contentWidth ?? "100%", maxHeight, paddingTop: topPadding, paddingBottom: SPACING.md }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.sm,
          paddingHorizontal: SCREEN_GUTTER,
          paddingBottom: SPACING.md,
        }}
      >
        <View style={{ flexGrow: 1, flexBasis: 0, minWidth: sideMinWidth, alignItems: "flex-start" }}>{headerLeading}</View>
        <View style={{ flexShrink: 1, alignItems: "center", gap: 2 }}>
          <AppText size="lg" heading weight="bold" accessibilityRole="header" style={{ textAlign: "center" }}>
            {title}
          </AppText>
          {description ? (
            <AppText size="sm" tone="secondary" style={{ textAlign: "center" }}>
              {description}
            </AppText>
          ) : null}
        </View>
        <View style={{ flexGrow: 1, flexBasis: 0, minWidth: sideMinWidth, alignItems: "flex-end" }}>{headerAction}</View>
      </View>
      {scrollable ? (
        <InputRevealingScrollView
          style={{ flexShrink: 1 }}
          refreshControl={refreshControl}
          contentContainerStyle={[{ paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.md }, contentContainerStyle]}
        >
          {children}
        </InputRevealingScrollView>
      ) : (
        <View style={{ flexShrink: 1 }}>{children}</View>
      )}
      {footer ? <View style={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SPACING.md }}>{footer}</View> : null}
    </View>
  );
}
