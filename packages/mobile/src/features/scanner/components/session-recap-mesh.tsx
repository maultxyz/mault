import { WRAPPED_SLIDE_MESH } from "@magic-vault/shared";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import {
  SESSION_RECAP_MESH_BLOBS,
  SESSION_RECAP_MESH_FADE_MS,
  SESSION_RECAP_MESH_SCALE,
  SESSION_RECAP_MESH_TURN_MS,
  SESSION_RECAP_SCRIM,
} from "@/lib/constants/scanner";
import type { SessionRecapMeshProps } from "@/lib/interfaces/scanner";

export function SessionRecapMesh({ slideType }: SessionRecapMeshProps) {
  const { base, colors } = WRAPPED_SLIDE_MESH[slideType];
  const reduceMotion = useReducedMotion();
  const whenMotionAllowed = useLayoutMotion();
  const turn = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    turn.value = withRepeat(withTiming(360, { duration: SESSION_RECAP_MESH_TURN_MS, easing: Easing.linear }), -1);
    return () => cancelAnimation(turn);
  }, [reduceMotion, turn]);

  const turningStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value}deg` }, { scale: SESSION_RECAP_MESH_SCALE }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      entering={whenMotionAllowed(FadeIn.duration(SESSION_RECAP_MESH_FADE_MS))}
      exiting={whenMotionAllowed(FadeOut.duration(SESSION_RECAP_MESH_FADE_MS))}
      style={[StyleSheet.absoluteFill, { backgroundColor: base }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, turningStyle]}>
        <Svg width="100%" height="100%">
          <Defs>
            {colors.map((color, index) => {
              const blob = SESSION_RECAP_MESH_BLOBS[index % SESSION_RECAP_MESH_BLOBS.length];
              return (
                <RadialGradient key={color} id={`blob-${index}`} cx={blob.cx} cy={blob.cy} r="60%" fx={blob.cx} fy={blob.cy}>
                  <Stop offset="0" stopColor={color} stopOpacity={0.9} />
                  <Stop offset="1" stopColor={color} stopOpacity={0} />
                </RadialGradient>
              );
            })}
          </Defs>
          {colors.map((color, index) => (
            <Rect key={color} width="100%" height="100%" fill={`url(#blob-${index})`} />
          ))}
        </Svg>
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: SESSION_RECAP_SCRIM }]} />
    </Animated.View>
  );
}
