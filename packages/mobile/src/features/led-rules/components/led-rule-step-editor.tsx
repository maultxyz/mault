import {
  LED_RULE_DURATION_MS_MAX,
  LED_RULE_DURATION_MS_MIN,
  LED_RULE_DURATION_MS_STEP,
  LED_RULE_EFFECTS,
  LED_RULE_PIXEL_PRESETS,
  ledPixelPresetOf,
  ledPixelsForPreset,
  type LedPixelPreset,
} from "@magic-vault/shared";
import { useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SliderField } from "@/components/ui/slider-field";
import { LedColorPicker } from "@/features/led-rules/components/led-color-picker";
import { LedPixelPicker } from "@/features/led-rules/components/led-pixel-picker";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { SPACING } from "@/lib/constants/theme";
import type { LedRuleStepEditorProps } from "@/lib/interfaces/led-rules";

export function LedRuleStepEditor({ control, index, ledsError }: LedRuleStepEditorProps) {
  const { t } = useTranslation();
  const number = index + 1;
  const color = useWatch({ control, name: `steps.${index}.color` });
  const effect = useWatch({ control, name: `steps.${index}.effect` });
  const [isCustom, setIsCustom] = useState(false);
  const translatedLedsError = translateFormErrorMessage(t, ledsError);

  return (
    <View style={{ gap: SPACING.lg }}>
      <Controller
        control={control}
        name={`steps.${index}.leds`}
        render={({ field }) => {
          const preset: LedPixelPreset = isCustom ? "custom" : ledPixelPresetOf(field.value);
          return (
            <View style={{ gap: SPACING.sm }}>
              <AppText weight="medium">{t("settings.ledRules.whichLights")}</AppText>
              <SegmentedControl
                options={LED_RULE_PIXEL_PRESETS.map((option) => ({
                  value: option,
                  label: t(`settings.ledRules.pixelPresets.${option}`),
                }))}
                value={preset}
                onChange={(next) => {
                  setIsCustom(next === "custom");
                  if (next !== "custom") field.onChange(ledPixelsForPreset(next));
                }}
              />
              {preset === "custom" ? (
                <LedPixelPicker value={field.value} color={color} onChange={field.onChange} error={translatedLedsError} />
              ) : translatedLedsError ? (
                <AppText size="sm" tone="destructive" accessibilityRole="alert">
                  {translatedLedsError}
                </AppText>
              ) : null}
            </View>
          );
        }}
      />
      <Controller
        control={control}
        name={`steps.${index}.color`}
        render={({ field }) => (
          <LedColorPicker label={t("settings.ledRules.color")} value={field.value} onChange={field.onChange} />
        )}
      />
      <Controller
        control={control}
        name={`steps.${index}.effect`}
        render={({ field }) => (
          <View style={{ gap: SPACING.sm }}>
            <AppText weight="medium">{t("settings.ledRules.effect")}</AppText>
            <SegmentedControl
              options={LED_RULE_EFFECTS.map((option) => ({
                value: option,
                label: t(`settings.ledRules.effects.${option}`),
              }))}
              value={field.value}
              onChange={field.onChange}
            />
            <AppText size="sm" tone="secondary">
              {t(`settings.ledRules.effectDescriptions.${effect}`)}
            </AppText>
          </View>
        )}
      />
      <Controller
        control={control}
        name={`steps.${index}.durationMs`}
        render={({ field }) => (
          <SliderField
            label={t("settings.ledRules.duration")}
            valueLabel={t("settings.ledRules.seconds", { value: field.value / 1000 })}
            accessibilityLabel={t("settings.ledRules.stepDuration", { number })}
            accessibilityValueText={t("settings.ledRules.seconds", { value: field.value / 1000 })}
            min={LED_RULE_DURATION_MS_MIN}
            max={LED_RULE_DURATION_MS_MAX}
            step={LED_RULE_DURATION_MS_STEP}
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />
    </View>
  );
}
