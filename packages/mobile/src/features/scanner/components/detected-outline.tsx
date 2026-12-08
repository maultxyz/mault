import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useSmoothedCorners } from "@/features/scanner/api/use-smoothed-corners";
import { contourPerimeter, coverTransform, roundedContourPath } from "@/features/scanner/lib/outline-path";
import {
  HOLD_STILL_PULSE_MIN_OPACITY,
  HOLD_STILL_PULSE_MS,
  HOLD_STILL_TRACK_OPACITY,
} from "@/lib/constants/scanner";
import type { HoldStillOutlineState } from "@/lib/interfaces/scanner";
import type { DetectedOutlineProps } from "@/lib/interfaces/ui";

export function DetectedOutline({
  corners: target,
  color,
  holdStillProgress = null,
  isIdentifying = false,
}: DetectedOutlineProps & HoldStillOutlineState) {
  const corners = useSmoothedCorners(target);
  const reduceMotion = useReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const pulse = useSharedValue(1);
  const pulses = isIdentifying && !reduceMotion;
  useEffect(() => {
    if (!pulses) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(withTiming(HOLD_STILL_PULSE_MIN_OPACITY, { duration: HOLD_STILL_PULSE_MS }), -1, true);
    return () => cancelAnimation(pulse);
  }, [pulses, pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));
  const { width, height } = size;
  const shortSide = Math.min(width, height);
  const lineWidth = Math.max(3, Math.round(shortSide * 0.011));
  const radius = Math.max(4, Math.round(shortSide * 0.0148));
  const transform = corners && width > 0 ? coverTransform(corners.frameWidth, corners.frameHeight, width, height) : null;
  const path = corners && transform ? roundedContourPath(corners.contour, transform, radius) : null;
  const tracksHoldStill = holdStillProgress !== null || isIdentifying;
  const filledFraction = isIdentifying ? 1 : (holdStillProgress ?? 1);
  const perimeter = corners && transform ? contourPerimeter(corners.contour, transform) : 0;

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, pulseStyle]}>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: corners?.opacity ?? 0 }]}
        onLayout={(event) => setSize(event.nativeEvent.layout)}
      >
        {path ? (
          <Svg width={width} height={height}>
            {tracksHoldStill ? (
              <Path
                d={path}
                fill="none"
                stroke={color}
                strokeOpacity={HOLD_STILL_TRACK_OPACITY}
                strokeWidth={lineWidth}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ) : null}
            <Path
              d={path}
              fill="none"
              stroke={color}
              strokeWidth={lineWidth}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray={tracksHoldStill && filledFraction < 1 ? [perimeter * filledFraction, perimeter] : undefined}
            />
          </Svg>
        ) : null}
      </View>
    </Animated.View>
  );
}
