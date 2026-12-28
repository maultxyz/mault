import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { IconBadge } from "@/components/ui/icon-badge";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import { useTheme } from "@/hooks/use-theme";
import {
  CELEBRATION_DELAY_MS,
  CELEBRATION_DURATION_MS,
  CELEBRATION_PIECES,
  DRAW_IN_EASING,
  POP_ENTERING,
} from "@/lib/constants/motion";
import { RADIUS } from "@/lib/constants/theme";
import { playSuccessHaptic } from "@/lib/haptics";
import type { ArrivingIconBadgeProps, CelebrationPieceProps } from "@/lib/interfaces/motion";

function CelebrationPiece({ progress, piece, color }: CelebrationPieceProps) {
  const angle = (piece.angleDegrees * Math.PI) / 180;
  const offsetX = Math.cos(angle) * piece.distance;
  const offsetY = Math.sin(angle) * piece.distance;
  const pieceStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.1, 0.6, 1], [0, 1, 1, 0]),
    transform: [
      { translateX: offsetX * progress.value },
      { translateY: offsetY * progress.value },
      { scale: interpolate(progress.value, [0, 0.4, 1], [0.4, 1, 0.5]) },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          top: "50%",
          left: "50%",
          width: piece.size,
          height: piece.size,
          marginTop: -piece.size / 2,
          marginLeft: -piece.size / 2,
          borderRadius: RADIUS.full,
          backgroundColor: color,
        },
        pieceStyle,
      ]}
    />
  );
}

export function ArrivingIconBadge({ celebrates = false, ...badge }: ArrivingIconBadgeProps) {
  const whenMotionAllowed = useLayoutMotion();
  const colors = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!celebrates) return;
    playSuccessHaptic();
    if (reduceMotion) return;
    progress.value = 0;
    progress.value = withDelay(
      CELEBRATION_DELAY_MS,
      withTiming(1, { duration: CELEBRATION_DURATION_MS, easing: DRAW_IN_EASING }),
    );
  }, [celebrates, progress, reduceMotion]);
  const pieceColors = [colors.primary, colors.success, colors.warning];
  return (
    <View>
      {celebrates && !reduceMotion ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        >
          {CELEBRATION_PIECES.map((piece, index) => (
            <CelebrationPiece
              key={piece.angleDegrees}
              progress={progress}
              piece={piece}
              color={pieceColors[index % pieceColors.length]}
            />
          ))}
        </View>
      ) : null}
      <Animated.View entering={whenMotionAllowed(POP_ENTERING)}>
        <IconBadge {...badge} />
      </Animated.View>
    </View>
  );
}
