import { WRAPPED_SLIDE_DURATION_MS, WRAPPED_SLIDE_MESH } from "@magic-vault/shared";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { SessionStats } from "@/features/scanner/components/session-stats";
import { SessionStorySlide } from "@/features/scanner/components/session-story-slide";
import { useTheme } from "@/hooks/use-theme";
import { SESSION_STORY_FADE_MS, SESSION_STORY_MIN_HEIGHT, SESSION_STORY_STEP_HEIGHT } from "@/lib/constants/scanner";
import { RADIUS, SCREEN_GUTTER, SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import type { SessionStoryProps } from "@/lib/interfaces/scanner";

export function SessionStory({ slides, recap, collectionName, onDone }: SessionStoryProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const slide = slides[Math.min(index, slides.length - 1)];
  const isOutro = slide.type === "outro";
  const advances = !isOutro && !isPaused && !reduceMotion;

  useEffect(() => {
    let isMounted = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((isEnabled) => {
      if (isMounted && isEnabled) setIsPaused(true);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!advances) return;
    const timer = setTimeout(() => setIndex((current) => current + 1), WRAPPED_SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [advances, index]);

  if (isOutro) {
    return (
      <View style={{ paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.md }}>
        <SessionStats recap={recap} />
        <Button label={t("scan.stats.backToScans")} onPress={onDone} />
      </View>
    );
  }

  return (
    <View style={{ paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.md, gap: SPACING.md }}>
      <View
        style={{
          minHeight: SESSION_STORY_MIN_HEIGHT,
          padding: SPACING.lg,
          gap: SPACING.lg,
          borderRadius: SURFACE_RADIUS,
          backgroundColor: WRAPPED_SLIDE_MESH[slide.type].base,
        }}
      >
        <View
          accessible
          accessibilityLabel={t("scan.stats.slidePosition", { current: index + 1, total: slides.length })}
          style={{ flexDirection: "row", gap: SPACING.xs }}
        >
          {slides.map((candidate, slideIndex) => (
            <View
              key={candidate.key}
              style={{
                flex: 1,
                height: SESSION_STORY_STEP_HEIGHT,
                borderRadius: RADIUS.full,
                backgroundColor: slideIndex <= index ? colors.onCamera : colors.onBrandSurface,
              }}
            />
          ))}
        </View>
        <Animated.View
          key={slide.key}
          entering={FadeIn.duration(SESSION_STORY_FADE_MS)}
          accessibilityLiveRegion="polite"
          style={{ flex: 1, justifyContent: "center" }}
        >
          <SessionStorySlide slide={slide} collectionName={collectionName} />
        </Animated.View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SPACING.sm }}>
        <IconButton
          icon="back"
          accessibilityLabel={t("scan.wrapped.previous")}
          disabled={index === 0}
          onPress={() => setIndex((current) => Math.max(0, current - 1))}
        />
        {reduceMotion ? (
          <AppText size="sm" tone="secondary">
            {t("scan.stats.slidePosition", { current: index + 1, total: slides.length })}
          </AppText>
        ) : (
          <IconButton
            icon={isPaused ? "play" : "pause"}
            accessibilityLabel={isPaused ? t("scan.wrapped.play") : t("scan.wrapped.pause")}
            onPress={() => setIsPaused((current) => !current)}
          />
        )}
        <Button variant="ghost" label={t("scan.wrapped.skipAll")} onPress={() => setIndex(slides.length - 1)} />
        <IconButton
          icon="chevron"
          accessibilityLabel={t("scan.wrapped.next")}
          onPress={() => setIndex((current) => current + 1)}
        />
      </View>
    </View>
  );
}
