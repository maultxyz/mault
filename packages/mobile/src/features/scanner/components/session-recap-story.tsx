import { WRAPPED_SLIDE_DURATION_MS } from "@magic-vault/shared";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeIn,
  cancelAnimation,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { CameraColorScope } from "@/features/scanner/components/camera-color-scope";
import { SessionRecapMesh } from "@/features/scanner/components/session-recap-mesh";
import { SessionRecapProgress } from "@/features/scanner/components/session-recap-progress";
import { SessionRecapSlide } from "@/features/scanner/components/session-recap-slide";
import { SessionStats } from "@/features/scanner/components/session-stats";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import { useScreenReaderEnabled } from "@/hooks/use-screen-reader-enabled";
import { useTheme } from "@/hooks/use-theme";
import { playSelectionHaptic, playSuccessHaptic } from "@/lib/haptics";
import {
  CAMERA_CONTROL_SIZE,
  SESSION_RECAP_CLOSE_SWIPE_DISTANCE,
  SESSION_RECAP_HOLD_DELAY_MS,
  SESSION_RECAP_PREVIOUS_ZONE_RATIO,
  SESSION_RECAP_TEXT_SHADOW,
} from "@/lib/constants/scanner";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { SessionRecapStoryProps } from "@/lib/interfaces/scanner";

export function SessionRecapStory({ slides, recap, collectionName, onClose }: SessionRecapStoryProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const isScreenReaderEnabled = useScreenReaderEnabled();
  const whenMotionAllowed = useLayoutMotion();
  const [index, setIndex] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [isPausedByViewer, setIsPausedByViewer] = useState(false);
  const progress = useSharedValue(0);
  const lastIndex = slides.length - 1;
  const slide = slides[Math.min(index, lastIndex)];
  const isOutro = slide.type === "outro";
  const storySlides = slides.filter((candidate) => candidate.type !== "outro");
  const advances = !isOutro && !isHolding && !isPausedByViewer && !reduceMotion && !isScreenReaderEnabled;

  const showSlide = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(nextIndex, lastIndex));
      if (clamped === index) return;
      cancelAnimation(progress);
      progress.value = 0;
      setIndex(clamped);
      if (slides[clamped].type === "outro") playSuccessHaptic();
    },
    [index, lastIndex, progress, slides],
  );
  const showNext = useCallback(() => showSlide(index + 1), [index, showSlide]);
  const showPrevious = useCallback(() => showSlide(index - 1), [index, showSlide]);
  const tapSlide = useCallback(
    (x: number) => {
      playSelectionHaptic();
      if (x < width * SESSION_RECAP_PREVIOUS_ZONE_RATIO) showPrevious();
      else showNext();
    },
    [showNext, showPrevious, width],
  );

  useEffect(() => {
    if (!advances) {
      cancelAnimation(progress);
      return;
    }
    progress.value = withTiming(
      1,
      { duration: (1 - progress.value) * WRAPPED_SLIDE_DURATION_MS, easing: Easing.linear },
      (finished) => {
        if (finished) scheduleOnRN(showNext);
      },
    );
    return () => cancelAnimation(progress);
  }, [advances, progress, showNext]);

  const tap = Gesture.Tap()
    .maxDuration(SESSION_RECAP_HOLD_DELAY_MS * 3)
    .onEnd((event, success) => {
      if (success) scheduleOnRN(tapSlide, event.x);
    });
  const hold = Gesture.LongPress()
    .minDuration(SESSION_RECAP_HOLD_DELAY_MS)
    .onStart(() => scheduleOnRN(setIsHolding, true))
    .onFinalize(() => scheduleOnRN(setIsHolding, false));
  const swipeDown = Gesture.Pan()
    .activeOffsetY(SPACING.lg)
    .failOffsetX([-SPACING.xl, SPACING.xl])
    .onEnd((event) => {
      if (event.translationY > SESSION_RECAP_CLOSE_SWIPE_DISTANCE) scheduleOnRN(onClose);
    });
  const storyGesture = Gesture.Race(swipeDown, hold, tap);

  const headerTextStyle = { color: colors.onCamera, opacity: 0.85, ...SESSION_RECAP_TEXT_SHADOW } as const;

  return (
    <CameraColorScope>
      <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: colors.cameraScrim }}>
        <SessionRecapMesh key={isOutro ? "outro" : slide.type} slideType={isOutro ? "intro" : slide.type} />
        <View style={{ flex: 1, paddingTop: insets.top + SPACING.sm, paddingBottom: insets.bottom + SPACING.md }}>
          <View style={{ paddingHorizontal: SCREEN_GUTTER, gap: SPACING.md }}>
            {!isOutro ? (
              <SessionRecapProgress slideKeys={storySlides.map((candidate) => candidate.key)} index={index} progress={progress} />
            ) : null}
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              <AppText size="sm" weight="semibold" numberOfLines={1} style={[headerTextStyle, { flex: 1 }]}>
                {isOutro ? t("scan.stats.openSummary") : collectionName}
              </AppText>
              {!isOutro && !reduceMotion && !isScreenReaderEnabled ? (
                <IconButton
                  icon={isPausedByViewer ? "play" : "pause"}
                  variant="camera"
                  size={CAMERA_CONTROL_SIZE}
                  accessibilityLabel={isPausedByViewer ? t("scan.wrapped.play") : t("scan.wrapped.pause")}
                  onPress={() => setIsPausedByViewer((current) => !current)}
                />
              ) : null}
              <IconButton
                icon="close"
                variant="camera"
                size={CAMERA_CONTROL_SIZE}
                accessibilityLabel={t("scan.wrapped.close")}
                onPress={onClose}
              />
            </View>
          </View>
          {isOutro ? (
            <Animated.View entering={whenMotionAllowed(FadeIn.duration(300))} style={{ flex: 1 }}>
              <ScrollView contentContainerStyle={{ padding: SCREEN_GUTTER, gap: SPACING.md }}>
                <SessionStats recap={recap} />
                <Button label={t("common.done")} onPress={onClose} />
              </ScrollView>
            </Animated.View>
          ) : (
            <GestureDetector gesture={storyGesture}>
              <View style={{ flex: 1, justifyContent: "center" }}>
                <SessionRecapSlide key={slide.key} slide={slide} collectionName={collectionName} />
              </View>
            </GestureDetector>
          )}
          {!isOutro ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: isScreenReaderEnabled ? "space-between" : "center",
                paddingHorizontal: SCREEN_GUTTER,
              }}
            >
              {isScreenReaderEnabled ? (
                <IconButton
                  icon="back"
                  variant="camera"
                  size={CAMERA_CONTROL_SIZE}
                  accessibilityLabel={t("scan.wrapped.previous")}
                  disabled={index === 0}
                  onPress={showPrevious}
                />
              ) : null}
              <Button variant="ghost" label={t("scan.wrapped.skipAll")} onPress={() => showSlide(lastIndex)} />
              {isScreenReaderEnabled ? (
                <IconButton
                  icon="chevron"
                  variant="camera"
                  size={CAMERA_CONTROL_SIZE}
                  accessibilityLabel={t("scan.wrapped.next")}
                  onPress={showNext}
                />
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </CameraColorScope>
  );
}
