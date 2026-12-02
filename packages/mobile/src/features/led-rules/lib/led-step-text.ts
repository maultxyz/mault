import { ledPixelPresetOf, type LedRuleStep } from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function ledStepLightsText(t: TFunction, leds: readonly number[]): string {
  const preset = ledPixelPresetOf(leds);
  return preset === "custom"
    ? t("settings.ledRules.ledCount", { count: leds.length })
    : t(`settings.ledRules.pixelPresets.${preset}`);
}

export function ledStepText(t: TFunction, step: LedRuleStep): string {
  return [
    ledStepLightsText(t, step.leds),
    t(`settings.ledRules.colors.${step.color}`),
    t(`settings.ledRules.effects.${step.effect}`),
    t("settings.ledRules.seconds", { value: step.durationMs / 1000 }),
  ].join(", ");
}
