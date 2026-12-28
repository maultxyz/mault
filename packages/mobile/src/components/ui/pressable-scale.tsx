import { Pressable, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { PRESS_IN_SPRING, PRESS_OUT_SPRING, PRESS_SCALE } from "@/lib/constants/motion";
import { PRESSED_OPACITY } from "@/lib/constants/ui";
import type { PressableScaleProps } from "@/lib/interfaces/motion";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PressableScale({ style, pressedScale = PRESS_SCALE, onPressIn, onPressOut, ...props }: PressableScaleProps) {
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const restingOpacity = Number(StyleSheet.flatten(style)?.opacity ?? 1);
  const pressStyle = useAnimatedStyle(() =>
    reduceMotion
      ? { opacity: pressed.value > 0 ? restingOpacity * PRESSED_OPACITY : restingOpacity }
      : { transform: [{ scale: 1 - (1 - pressedScale) * pressed.value }] },
  );
  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => {
        pressed.value = reduceMotion ? 1 : withSpring(1, PRESS_IN_SPRING);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.value = reduceMotion ? 0 : withSpring(0, PRESS_OUT_SPRING);
        onPressOut?.(event);
      }}
      style={[style, pressStyle]}
    />
  );
}
