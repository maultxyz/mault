import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import {
  CARD_SWIPE_ACTIVATION_OFFSET,
  CARD_SWIPE_DISTANCE,
  CARD_SWIPE_END_OF_LIST_RESISTANCE,
  CARD_SWIPE_FAIL_OFFSET,
  CARD_SWIPE_FLING_VELOCITY,
  CARD_SWIPE_MIN_FLING_DISTANCE,
} from "@/lib/constants/cards";
import { SELECTION_SPRING } from "@/lib/constants/motion";
import type { CardSwipeNavigationProps } from "@/lib/interfaces/cards";

export function CardSwipeNavigation({ neighbours, onOpen, children }: CardSwipeNavigationProps) {
  const reduceMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const hasPrevious = !!neighbours?.previous;
  const hasNext = !!neighbours?.next;

  const openNeighbour = (direction: "previous" | "next") => {
    const neighbour = neighbours?.[direction];
    if (neighbour) onOpen(neighbour);
  };

  const swipe = Gesture.Pan()
    .enabled(hasPrevious || hasNext)
    .maxPointers(1)
    .activeOffsetX([-CARD_SWIPE_ACTIVATION_OFFSET, CARD_SWIPE_ACTIVATION_OFFSET])
    .failOffsetY([-CARD_SWIPE_FAIL_OFFSET, CARD_SWIPE_FAIL_OFFSET])
    .onUpdate(({ translationX }) => {
      if (reduceMotion) return;
      const hasNeighbour = translationX > 0 ? hasPrevious : hasNext;
      offset.value = hasNeighbour ? translationX : translationX * CARD_SWIPE_END_OF_LIST_RESISTANCE;
    })
    .onEnd(({ translationX, velocityX }) => {
      const isFling =
        Math.abs(translationX) > CARD_SWIPE_MIN_FLING_DISTANCE &&
        Math.abs(velocityX) > CARD_SWIPE_FLING_VELOCITY &&
        Math.sign(velocityX) === Math.sign(translationX);
      if (!isFling && Math.abs(translationX) < CARD_SWIPE_DISTANCE) return;
      if (translationX > 0 ? hasPrevious : hasNext) {
        scheduleOnRN(openNeighbour, translationX > 0 ? "previous" : "next");
      }
    })
    .onFinalize(() => {
      offset.value = reduceMotion ? 0 : withSpring(0, SELECTION_SPRING);
    });

  const contentStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View style={[{ flex: 1 }, contentStyle]}>{children}</Animated.View>
    </GestureDetector>
  );
}
