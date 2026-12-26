import { useEffect, useId, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import {
  AUTO_CHECK_GLOW_CYCLE_MS,
  AUTO_CHECK_GLOW_DISPLAY_CORNER_RADIUS,
  AUTO_CHECK_GLOW_FADE_MS,
  AUTO_CHECK_GLOW_LAYERS,
  AUTO_CHECK_GLOW_STROKES,
} from "@/lib/constants/cards";
import type { ReviewAutoCheckGlowLayerProps, ReviewAutoCheckGlowProps } from "@/lib/interfaces/cards";

function ReviewAutoCheckGlowLayer({
  layer,
  index,
  width,
  height,
  bottomCornerRadius,
  cycleProgress,
}: ReviewAutoCheckGlowLayerProps) {
  const id = useId();
  const layerCount = AUTO_CHECK_GLOW_LAYERS.length;
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: index === 0 ? 1 : (1 + Math.cos(2 * Math.PI * (cycleProgress.value - index / layerCount))) / 2,
  }));
  const r = bottomCornerRadius;
  const outline = `M0 0H${width}V${height - r}A${r} ${r} 0 0 1 ${width - r} ${height}H${r}A${r} ${r} 0 0 1 0 ${height - r}Z`;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, animatedStyle]}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={id} x1={layer.x1} y1={layer.y1} x2={layer.x2} y2={layer.y2}>
            {layer.colors.map((color, colorIndex) => (
              <Stop key={color} offset={colorIndex / (layer.colors.length - 1)} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
        {AUTO_CHECK_GLOW_STROKES.map((stroke) => (
          <Path
            key={stroke.depth}
            d={outline}
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth={stroke.depth * 2}
            strokeOpacity={stroke.opacity}
          />
        ))}
      </Svg>
    </Animated.View>
  );
}

export function ReviewAutoCheckGlow({ isActive }: ReviewAutoCheckGlowProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const cycleProgress = useSharedValue(0);
  const visibility = useSharedValue(0);

  useEffect(() => {
    visibility.value = withTiming(isActive ? 1 : 0, { duration: reduceMotion ? 0 : AUTO_CHECK_GLOW_FADE_MS });
  }, [isActive, reduceMotion, visibility]);

  useEffect(() => {
    if (!isActive || reduceMotion) return;
    cycleProgress.value = 0;
    cycleProgress.value = withRepeat(
      withTiming(1, { duration: AUTO_CHECK_GLOW_CYCLE_MS, easing: Easing.linear }),
      -1,
    );
    return () => cancelAnimation(cycleProgress);
  }, [isActive, reduceMotion, cycleProgress]);

  const visibilityStyle = useAnimatedStyle(() => ({ opacity: visibility.value }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ nativeEvent }) =>
        setSize({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })
      }
      style={[StyleSheet.absoluteFill, visibilityStyle]}
    >
      {size.width > 0 && size.height > 0
        ? AUTO_CHECK_GLOW_LAYERS.map((layer, index) => (
            <ReviewAutoCheckGlowLayer
              key={layer.key}
              layer={layer}
              index={index}
              width={size.width}
              height={size.height}
              bottomCornerRadius={insets.bottom > 0 ? AUTO_CHECK_GLOW_DISPLAY_CORNER_RADIUS : 0}
              cycleProgress={cycleProgress}
            />
          ))
        : null}
    </Animated.View>
  );
}
