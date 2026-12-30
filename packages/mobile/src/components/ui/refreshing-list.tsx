import { useEffect } from "react";
import { AccessibilityInfo, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { LoadingLogo } from "@/components/ui/loading-logo";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import { useTheme } from "@/hooks/use-theme";
import { LOADING_LOGO_INLINE_SIZE, REFRESHING_LIST_OPACITY } from "@/lib/constants/loading";
import { REFRESHING_LIST_ENTER_DELAY_MS } from "@/lib/constants/motion";
import { CONTROL_RADIUS, FLOATING_BUTTON_SHADOW, SPACING } from "@/lib/constants/theme";
import { TRANSIENT_ENTER_MS, TRANSIENT_EXIT_MS } from "@/lib/constants/ui";
import type { RefreshingListProps } from "@/lib/interfaces/loading";

export function RefreshingList({ isRefreshing, children }: RefreshingListProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const whenMotionAllowed = useLayoutMotion();
  const label = t("common.loadingResults");

  useEffect(() => {
    if (isRefreshing) AccessibilityInfo.announceForAccessibility(label);
  }, [isRefreshing, label]);

  return (
    <View style={{ flex: 1 }}>
      <View accessibilityState={{ busy: isRefreshing }} style={{ flex: 1, opacity: isRefreshing ? REFRESHING_LIST_OPACITY : 1 }}>
        {children}
      </View>
      {isRefreshing ? (
        <Animated.View
          entering={whenMotionAllowed(FadeIn.duration(TRANSIENT_ENTER_MS).delay(REFRESHING_LIST_ENTER_DELAY_MS))}
          exiting={whenMotionAllowed(FadeOut.duration(TRANSIENT_EXIT_MS))}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: "absolute", top: SPACING.md, left: 0, right: 0, alignItems: "center" }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.sm,
              paddingHorizontal: SPACING.lg,
              paddingVertical: SPACING.sm,
              borderRadius: CONTROL_RADIUS,
              backgroundColor: colors.popover,
              ...FLOATING_BUTTON_SHADOW,
              shadowColor: colors.popoverShadow,
            }}
          >
            <LoadingLogo size={LOADING_LOGO_INLINE_SIZE} />
            <AppText size="sm" weight="semibold">
              {label}
            </AppText>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}
