import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import {
  SCAN_GIFT_REVEAL_HIGHLIGHT_MS,
  SCAN_GIFT_REVEAL_THEMES,
  SCAN_GIFT_REVEAL_UNWRAP_MS,
  SCAN_GIFT_REVEAL_WIGGLE_MS,
} from "@magic-vault/shared";
import { PixelPatternHalf } from "@/features/seasonal/components/pixel-pattern-half";
import { PixelSpriteImage } from "@/features/seasonal/components/pixel-sprite-image";
import { useSeasonalTheme } from "@/hooks/use-seasonal-theme";
import {
  markScanGiftUnwrapped,
  useWrappedScanGiftReveal,
} from "@/features/scanner/lib/scan-gift-reveal-store";
import {
  SCAN_GIFT_WRAP_BOW_RISE,
  SCAN_GIFT_WRAP_GLOW_FADE_MS,
  SCAN_GIFT_WRAP_GLOW_INSET,
  SCAN_GIFT_WRAP_HALF_ROTATION_DEGREES,
  SCAN_GIFT_WRAP_HALF_TRAVEL,
  SCAN_GIFT_WRAP_SPARKLE_MS,
  SCAN_GIFT_WRAP_SPARKLE_PIXEL_SIZE,
  SCAN_GIFT_WRAP_SPARKLES,
  SCAN_GIFT_WRAP_TOPPER_PIXEL_SIZE,
  SCAN_GIFT_WRAP_TOPPER_TOP_INSET,
  SCAN_GIFT_WRAP_WIGGLE_DEGREES,
} from "@/lib/constants/scan-gift-reveal";
import { CARD_THUMBNAIL_RADIUS } from "@/lib/constants/theme";
import type { ScanGiftWrapProps, ScanGiftWrapSparkleProps } from "@/lib/interfaces/scanner";

function GiftWrapSparkle({ progress, offsetX, offsetY, sparkle }: ScanGiftWrapSparkleProps) {
  const sparkleWidth = sparkle.rows[0].length * SCAN_GIFT_WRAP_SPARKLE_PIXEL_SIZE;
  const sparkleHeight = sparkle.rows.length * SCAN_GIFT_WRAP_SPARKLE_PIXEL_SIZE;
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.3, 1], [0, 1, 0]),
    transform: [
      { translateX: offsetX * progress.value },
      { translateY: offsetY * progress.value },
      { scale: 0.4 + 0.6 * progress.value },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: "50%",
          top: "50%",
          marginLeft: -sparkleWidth / 2,
          marginTop: -sparkleHeight / 2,
        },
        style,
      ]}
    >
      <PixelSpriteImage sprite={sparkle} pixelSize={SCAN_GIFT_WRAP_SPARKLE_PIXEL_SIZE} />
    </Animated.View>
  );
}

export function ScanGiftWrap({ scanId, isVisible, children }: ScanGiftWrapProps) {
  const reduceMotion = useReducedMotion();
  const wrappedReveal = useWrappedScanGiftReveal(scanId);
  const seasonalTheme = useSeasonalTheme();
  const revealTheme = seasonalTheme ? SCAN_GIFT_REVEAL_THEMES[seasonalTheme] : null;
  const [unwrappingScanId, setUnwrappingScanId] = useState<string | null>(null);
  const [overlaySize, setOverlaySize] = useState<{ width: number; height: number } | null>(null);
  const skippedScanId = !revealTheme && wrappedReveal ? wrappedReveal.scanId : null;
  useEffect(() => {
    if (skippedScanId) markScanGiftUnwrapped(skippedScanId);
  }, [skippedScanId]);
  if (isVisible && wrappedReveal && revealTheme && unwrappingScanId !== wrappedReveal.scanId) {
    setUnwrappingScanId(wrappedReveal.scanId);
  }
  const activeScanId = unwrappingScanId != null && unwrappingScanId === scanId ? unwrappingScanId : null;
  const wiggle = useSharedValue(0);
  const unwrap = useSharedValue(0);
  const glow = useSharedValue(0);
  const sparkle = useSharedValue(0);

  useEffect(() => {
    if (!activeScanId) return;
    const finish = () => {
      markScanGiftUnwrapped(activeScanId);
      setUnwrappingScanId((current) => (current === activeScanId ? null : current));
    };
    const playHaptic = () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    };
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (reduceMotion) {
      unwrap.value = 1;
      sparkle.value = 0;
      glow.value = 1;
      playHaptic();
      timers.push(setTimeout(finish, SCAN_GIFT_REVEAL_HIGHLIGHT_MS));
    } else {
      unwrap.value = 0;
      sparkle.value = 0;
      glow.value = 0;
      const wiggleStep = { duration: SCAN_GIFT_REVEAL_WIGGLE_MS / SCAN_GIFT_WRAP_WIGGLE_DEGREES.length };
      wiggle.value = withSequence(
        ...SCAN_GIFT_WRAP_WIGGLE_DEGREES.map((degrees) => withTiming(degrees, wiggleStep)),
      );
      unwrap.value = withDelay(
        SCAN_GIFT_REVEAL_WIGGLE_MS,
        withTiming(1, { duration: SCAN_GIFT_REVEAL_UNWRAP_MS, easing: Easing.out(Easing.cubic) }),
      );
      const highlightStartMs = SCAN_GIFT_REVEAL_WIGGLE_MS + SCAN_GIFT_REVEAL_UNWRAP_MS / 2;
      sparkle.value = withDelay(highlightStartMs, withTiming(1, { duration: SCAN_GIFT_WRAP_SPARKLE_MS }));
      glow.value = withDelay(
        highlightStartMs,
        withSequence(
          withTiming(1, { duration: SCAN_GIFT_WRAP_GLOW_FADE_MS }),
          withDelay(
            SCAN_GIFT_REVEAL_UNWRAP_MS / 2 + SCAN_GIFT_REVEAL_HIGHLIGHT_MS - 2 * SCAN_GIFT_WRAP_GLOW_FADE_MS,
            withTiming(0, { duration: SCAN_GIFT_WRAP_GLOW_FADE_MS }),
          ),
        ),
      );
      timers.push(setTimeout(playHaptic, SCAN_GIFT_REVEAL_WIGGLE_MS));
      timers.push(
        setTimeout(finish, SCAN_GIFT_REVEAL_WIGGLE_MS + SCAN_GIFT_REVEAL_UNWRAP_MS + SCAN_GIFT_REVEAL_HIGHLIGHT_MS),
      );
    }
    return () => {
      timers.forEach(clearTimeout);
      cancelAnimation(wiggle);
      wiggle.value = 0;
    };
  }, [activeScanId, glow, reduceMotion, sparkle, unwrap, wiggle]);

  const wiggleStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wiggle.value}deg` }] }));
  const paperOpacity = (progress: number) => {
    "worklet";
    return interpolate(progress, [0, 0.4, 1], [1, 1, 0], Extrapolation.CLAMP);
  };
  const leftHalfStyle = useAnimatedStyle(() => ({
    opacity: paperOpacity(unwrap.value),
    transform: [
      { translateX: -SCAN_GIFT_WRAP_HALF_TRAVEL * unwrap.value },
      { rotate: `${-SCAN_GIFT_WRAP_HALF_ROTATION_DEGREES * unwrap.value}deg` },
    ],
  }));
  const rightHalfStyle = useAnimatedStyle(() => ({
    opacity: paperOpacity(unwrap.value),
    transform: [
      { translateX: SCAN_GIFT_WRAP_HALF_TRAVEL * unwrap.value },
      { rotate: `${SCAN_GIFT_WRAP_HALF_ROTATION_DEGREES * unwrap.value}deg` },
    ],
  }));
  const bowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(unwrap.value, [0, 0.5], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: -SCAN_GIFT_WRAP_BOW_RISE * unwrap.value },
      { scale: 1 + 0.8 * unwrap.value },
    ],
  }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

  const handleOverlayLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setOverlaySize((current) =>
      current?.width === width && current.height === height ? current : { width, height },
    );
  };
  const topper = revealTheme?.topper;
  const topperWidth = topper ? topper.rows[0].length * SCAN_GIFT_WRAP_TOPPER_PIXEL_SIZE : 0;
  const topperHeight = topper ? topper.rows.length * SCAN_GIFT_WRAP_TOPPER_PIXEL_SIZE : 0;
  const halfStyle = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

  return (
    <Animated.View style={wiggleStyle}>
      {children}
      {activeScanId && revealTheme ? (
        <View
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onLayout={handleOverlayLayout}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        >
          <Animated.View
            style={[
              {
                position: "absolute",
                top: -SCAN_GIFT_WRAP_GLOW_INSET,
                left: -SCAN_GIFT_WRAP_GLOW_INSET,
                right: -SCAN_GIFT_WRAP_GLOW_INSET,
                bottom: -SCAN_GIFT_WRAP_GLOW_INSET,
                borderRadius: CARD_THUMBNAIL_RADIUS + SCAN_GIFT_WRAP_GLOW_INSET,
                borderWidth: 2,
                borderColor: revealTheme.accent,
                shadowColor: revealTheme.accent,
                shadowOpacity: 0.9,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 0 },
              },
              glowStyle,
            ]}
          />
          {reduceMotion || !overlaySize ? null : (
            <>
              <Animated.View style={[halfStyle, leftHalfStyle]}>
                <PixelPatternHalf
                  revealTheme={revealTheme}
                  side="left"
                  width={overlaySize.width}
                  height={overlaySize.height}
                />
              </Animated.View>
              <Animated.View style={[halfStyle, rightHalfStyle]}>
                <PixelPatternHalf
                  revealTheme={revealTheme}
                  side="right"
                  width={overlaySize.width}
                  height={overlaySize.height}
                />
              </Animated.View>
              <Animated.View
                style={[
                  {
                    position: "absolute",
                    left: (overlaySize.width - topperWidth) / 2,
                    top:
                      revealTheme.topperPlacement === "top"
                        ? SCAN_GIFT_WRAP_TOPPER_TOP_INSET
                        : (overlaySize.height - topperHeight) / 2,
                  },
                  bowStyle,
                ]}
              >
                <PixelSpriteImage sprite={revealTheme.topper} pixelSize={SCAN_GIFT_WRAP_TOPPER_PIXEL_SIZE} />
              </Animated.View>
              {SCAN_GIFT_WRAP_SPARKLES.map((sparkleOffset) => (
                <GiftWrapSparkle
                  key={`${sparkleOffset.x}-${sparkleOffset.y}`}
                  progress={sparkle}
                  offsetX={sparkleOffset.x}
                  offsetY={sparkleOffset.y}
                  sparkle={revealTheme.sparkle}
                />
              ))}
            </>
          )}
        </View>
      ) : null}
    </Animated.View>
  );
}
