import {
  LED_RULE_ALL_PIXELS,
  ledRuleTotalDurationMs,
  ledSequenceFrameAt,
  ledStepStartMs,
} from "@magic-vault/shared";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ledStepText } from "@/features/led-rules/lib/led-step-text";
import { useTheme } from "@/hooks/use-theme";
import {
  LED_PREVIEW_DOT_SIZE,
  LED_PREVIEW_FRAME_MS,
  LED_PREVIEW_MIN_LIT_OPACITY,
  LED_PREVIEW_UNLIT_OPACITY,
} from "@/lib/constants/led-rules";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import type { LedStripPreviewProps } from "@/lib/interfaces/led-rules";

export function LedStripPreview({ steps, selectedStep }: LedStripPreviewProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const reduceMotion = useReducedMotion();
  const [playStartedAt, setPlayStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const totalMs = ledRuleTotalDurationMs(steps);

  useEffect(() => {
    if (playStartedAt === null) return;
    const timer = setInterval(() => {
      const elapsed = Date.now() - playStartedAt;
      if (elapsed >= totalMs) {
        setPlayStartedAt(null);
        return;
      }
      setElapsedMs(elapsed);
    }, LED_PREVIEW_FRAME_MS);
    return () => clearInterval(timer);
  }, [playStartedAt, totalMs]);

  const isPlaying = playStartedAt !== null;
  const frame = isPlaying
    ? ledSequenceFrameAt(steps, elapsedMs, !reduceMotion)
    : ledSequenceFrameAt(steps, ledStepStartMs(steps, selectedStep), false);
  const shownStep = frame.stepIndex ?? selectedStep;
  const step = steps[shownStep];
  const description = step
    ? steps.length > 1
      ? t("settings.ledRules.previewStep", {
          number: shownStep + 1,
          count: steps.length,
          summary: ledStepText(t, step),
        })
      : ledStepText(t, step)
    : "";

  return (
    <View style={{ gap: SPACING.sm }}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t("settings.ledRules.previewLabel", { description })}
        style={{
          gap: SPACING.sm,
          padding: SPACING.md,
          borderRadius: SURFACE_RADIUS,
          backgroundColor: colors.muted,
        }}
      >
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              {LED_RULE_ALL_PIXELS.map((pixel) => {
                const lit = frame.pixels[pixel];
                return (
                  <View
                    key={pixel}
                    style={{
                      width: LED_PREVIEW_DOT_SIZE,
                      height: LED_PREVIEW_DOT_SIZE,
                      borderRadius: LED_PREVIEW_DOT_SIZE / 2,
                      backgroundColor: lit ? lit.color : colors.foreground,
                      opacity: lit
                        ? LED_PREVIEW_MIN_LIT_OPACITY + (1 - LED_PREVIEW_MIN_LIT_OPACITY) * lit.intensity
                        : LED_PREVIEW_UNLIT_OPACITY,
                      shadowColor: lit ? lit.color : "transparent",
                      shadowOpacity: lit ? lit.intensity : 0,
                      shadowRadius: LED_PREVIEW_DOT_SIZE / 2,
                      shadowOffset: { width: 0, height: 0 },
                    }}
                  />
                );
              })}
            </View>
      </View>
      <Button
        variant="secondary"
        icon={isPlaying ? "stop" : "play"}
        label={isPlaying ? t("settings.ledRules.stop") : t("settings.ledRules.play")}
        disabled={totalMs === 0}
        onPress={() => {
          setElapsedMs(0);
          setPlayStartedAt(isPlaying ? null : Date.now());
        }}
      />
    </View>
  );
}
