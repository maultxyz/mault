import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { DRAW_IN_DURATION_MS, DRAW_IN_EASING } from "@/lib/constants/motion";
import type { DrawInRevealProps } from "@/lib/interfaces/motion";

export function DrawInReveal({ children, width, coverColor, style }: DrawInRevealProps) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!reduceMotion) progress.value = withTiming(1, { duration: DRAW_IN_DURATION_MS, easing: DRAW_IN_EASING });
  }, [progress, reduceMotion]);
  const coverStyle = useAnimatedStyle(() => ({ transform: [{ translateX: width * progress.value }] }));
  return (
    <View pointerEvents="none" style={[{ overflow: "hidden" }, style]}>
      {children}
      {reduceMotion ? null : <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: coverColor }, coverStyle]} />}
    </View>
  );
}
