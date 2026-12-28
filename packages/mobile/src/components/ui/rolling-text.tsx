import { useWindowDimensions } from "react-native";
import Animated, { FadeInDown, LayoutAnimationConfig, useReducedMotion } from "react-native-reanimated";
import { AppText } from "@/components/ui/app-text";
import {
  ROLLING_CHARACTER_EASING,
  ROLLING_CHARACTER_ENTER_DELAY_MS,
  ROLLING_CHARACTER_ENTER_MS,
  ROLLING_CHARACTER_EXITING,
  ROLLING_CHARACTER_STAGGER_MS,
  ROLLING_CHARACTER_WIDTH_RATIO,
  ROW_LAYOUT,
} from "@/lib/constants/motion";
import { FONT_SIZE } from "@/lib/constants/theme";
import type { RollingTextProps } from "@/lib/interfaces/motion";

export function RollingText({ value, size, maxWidth, ...props }: RollingTextProps) {
  const reduceMotion = useReducedMotion();
  const { fontScale } = useWindowDimensions();
  const characters = Array.from(value);
  const estimatedWidth = characters.length * FONT_SIZE[size] * ROLLING_CHARACTER_WIDTH_RATIO * fontScale;
  if (reduceMotion || !/\d/.test(value) || estimatedWidth > maxWidth) {
    return (
      <AppText {...props} size={size} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
    );
  }
  return (
    <LayoutAnimationConfig skipEntering>
      <Animated.View style={{ flexDirection: "row" }}>
        {characters.map((character, index) => (
          <Animated.View
            key={`${characters.length - index}-${character}`}
            entering={FadeInDown.delay(ROLLING_CHARACTER_ENTER_DELAY_MS + index * ROLLING_CHARACTER_STAGGER_MS)
              .duration(ROLLING_CHARACTER_ENTER_MS)
              .easing(ROLLING_CHARACTER_EASING)}
            exiting={ROLLING_CHARACTER_EXITING}
            layout={ROW_LAYOUT}
          >
            <AppText {...props} size={size}>
              {character}
            </AppText>
          </Animated.View>
        ))}
      </Animated.View>
    </LayoutAnimationConfig>
  );
}
