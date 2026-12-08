import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useTheme } from "@/hooks/use-theme";
import { RADIUS } from "@/lib/constants/theme";
import { PROGRESS_BAR_CHANGE_MS, PROGRESS_BAR_HEIGHT } from "@/lib/constants/ui";
import type { ProgressBarProps } from "@/lib/interfaces/ui";

export function ProgressBar({ fraction, accessibilityValue }: ProgressBarProps) {
  const colors = useTheme();
  const percent = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
  const shownPercent = useSharedValue(percent);
  useEffect(() => {
    shownPercent.value = withTiming(percent, { duration: PROGRESS_BAR_CHANGE_MS });
  }, [percent, shownPercent]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${shownPercent.value}%` }));
  return (
    <View
      accessibilityRole={accessibilityValue ? "progressbar" : undefined}
      accessibilityValue={accessibilityValue}
      style={{ flex: 1, height: PROGRESS_BAR_HEIGHT, borderRadius: RADIUS.full, backgroundColor: colors.tonal, overflow: "hidden" }}
    >
      <Animated.View style={[{ height: "100%", borderRadius: RADIUS.full, backgroundColor: colors.primary }, fillStyle]} />
    </View>
  );
}
