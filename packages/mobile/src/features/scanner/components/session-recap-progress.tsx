import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useTheme } from "@/hooks/use-theme";
import { SESSION_STORY_STEP_HEIGHT } from "@/lib/constants/scanner";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import type { SessionRecapProgressProps, SessionRecapProgressSegmentProps } from "@/lib/interfaces/scanner";

function ProgressSegment({ position, index, progress }: SessionRecapProgressSegmentProps) {
  const colors = useTheme();
  const fillStyle = useAnimatedStyle(() => {
    const filled = position < index ? 1 : position === index ? progress.value : 0;
    return { width: `${filled * 100}%` };
  });
  return (
    <View
      style={{
        flex: 1,
        height: SESSION_STORY_STEP_HEIGHT,
        borderRadius: RADIUS.full,
        overflow: "hidden",
        backgroundColor: colors.onBrandSurface,
      }}
    >
      <Animated.View style={[{ height: "100%", backgroundColor: colors.onCamera }, fillStyle]} />
    </View>
  );
}

export function SessionRecapProgress({ slideKeys, index, progress }: SessionRecapProgressProps) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row", gap: SPACING.xs }}>
      {slideKeys.map((key, position) => (
        <ProgressSegment key={key} position={position} index={index} progress={progress} />
      ))}
    </View>
  );
}
