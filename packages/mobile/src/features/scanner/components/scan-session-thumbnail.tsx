import { useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { CardArt } from "@/components/cards/card-art";
import { AppText } from "@/components/ui/app-text";
import { ScanGiftWrap } from "@/features/scanner/components/scan-gift-wrap";
import { useCompactCount } from "@/hooks/use-compact-count";
import { useTheme } from "@/hooks/use-theme";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { CARD_THUMBNAIL_RADIUS } from "@/lib/constants/theme";
import {
  SCAN_SESSION_THUMBNAIL_POP_MS,
  SCAN_SESSION_THUMBNAIL_POP_SCALE,
  SCAN_SESSION_THUMBNAIL_WIDTH,
} from "@/lib/constants/ui";
import type { ScanSessionThumbnailProps } from "@/lib/interfaces/ui";

export function ScanSessionThumbnail({
  scanId,
  isVisible,
  imageUrl,
  placeholderUrl,
  count,
  accessibilityLabel,
  onPress,
}: ScanSessionThumbnailProps) {
  const colors = useTheme();
  const compactCount = useCompactCount()(count);
  const reduceMotion = useReducedMotion();
  const popScale = useSharedValue(1);
  useEffect(() => {
    if (reduceMotion || count === 0) return;
    popScale.value = withSequence(
      withTiming(SCAN_SESSION_THUMBNAIL_POP_SCALE, { duration: SCAN_SESSION_THUMBNAIL_POP_MS }),
      withTiming(1, { duration: SCAN_SESSION_THUMBNAIL_POP_MS }),
    );
  }, [count, reduceMotion, popScale]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: popScale.value }] }));
  return (
    <ScanGiftWrap scanId={scanId} isVisible={isVisible}>
      <Animated.View style={popStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => ({
          width: SCAN_SESSION_THUMBNAIL_WIDTH,
          aspectRatio: CARD_ASPECT_RATIO,
          borderRadius: CARD_THUMBNAIL_RADIUS,
          borderWidth: 2,
          borderColor: colors.onCamera,
          overflow: "hidden",
          backgroundColor: colors.cameraScrim,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        })}
      >
        {imageUrl ? (
          <CardArt
            imageUrl={imageUrl}
            placeholderUrl={placeholderUrl}
            accessible={false}
            style={{ flex: 1 }}
            contentFit="cover"
          />
        ) : null}
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            backgroundColor: colors.cameraScrim,
          }}
        >
          <AppText size="2xs" weight="semibold" accessible={false} style={{ color: colors.onCamera }}>
            {compactCount.value}
          </AppText>
        </View>
      </Pressable>
      </Animated.View>
    </ScanGiftWrap>
  );
}
