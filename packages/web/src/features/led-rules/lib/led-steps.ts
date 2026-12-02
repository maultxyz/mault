import { LED_RULE_SECONDS_FRACTION_DIGITS, LED_RULE_SECONDS_PER_MS } from "@/lib/constants/led-rules";
import { ledPixelPresetOf, type LedRuleStep } from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function ledDurationSeconds(durationMs: number, language: string): string {
  return (durationMs * LED_RULE_SECONDS_PER_MS).toLocaleString(language, {
    maximumFractionDigits: LED_RULE_SECONDS_FRACTION_DIGITS,
  });
}

export function ledStepLightsLabel(step: LedRuleStep, t: TFunction<"led-rules">): string {
  const preset = ledPixelPresetOf(step.leds);
  return preset === "custom"
    ? t("lights.count", { count: step.leds.length })
    : t(`lights.presets.${preset}`);
}

export function ledStepDescription(
  step: LedRuleStep,
  t: TFunction<"led-rules">,
  language: string,
): string {
  return t("lights.description", {
    lights: ledStepLightsLabel(step, t),
    color: t(`colors.${step.color}`).toLocaleLowerCase(language),
    effect: t(`effects.${step.effect}.label`).toLocaleLowerCase(language),
    seconds: ledDurationSeconds(step.durationMs, language),
  });
}
