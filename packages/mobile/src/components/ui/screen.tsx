import { useContext } from "react";
import { ScrollView, View } from "react-native";
import { BottomActionBar } from "@/components/ui/bottom-action-bar";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { PullToRefreshControl } from "@/components/ui/pull-to-refresh-control";
import { SafeAreaView } from "react-native-safe-area-context";
import { useReadableContentStyle } from "@/hooks/use-readable-content-style";
import { useTheme } from "@/hooks/use-theme";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { ScreenProps } from "@/lib/interfaces/ui";
import { OfflineBannerHostContext } from "@/lib/offline-banner-host-context";

export function Screen({
  children,
  scroll = true,
  padded = true,
  onRefresh,
  edges = [],
  header,
  footer,
  contentStartsWithList = false,
  fullWidth = false,
}: ScreenProps) {
  const readableContentStyle = useReadableContentStyle();
  const contentWidthStyle = fullWidth ? undefined : readableContentStyle;
  const colors = useTheme();
  const isOfflineBannerHosted = useContext(OfflineBannerHostContext);
  const padding = padded ? SCREEN_GUTTER : 0;
  const topPadding = contentStartsWithList ? 0 : padding;
  const safeEdges = header ? edges.filter((edge) => edge !== "top") : edges;
  return (
    <SafeAreaView edges={safeEdges} style={{ flex: 1, backgroundColor: colors.background }}>
      {header}
      {isOfflineBannerHosted ? null : <OfflineBanner />}
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[
            {
              paddingHorizontal: padding,
              paddingTop: topPadding,
              paddingBottom: footer ? padding : padding + SPACING.xxl,
              gap: SPACING.lg + SPACING.xs,
            },
            contentWidthStyle,
          ]}
          refreshControl={onRefresh ? <PullToRefreshControl onRefresh={onRefresh} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, paddingHorizontal: padding, paddingTop: topPadding }, contentWidthStyle]}>
          {children}
        </View>
      )}
      {footer ? <BottomActionBar>{footer}</BottomActionBar> : null}
    </SafeAreaView>
  );
}
