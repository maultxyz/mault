import {
  LED_RULE_COLOR_LEVELS,
  LED_RULE_EFFECTS,
  LED_RULE_PIXEL_COUNT,
} from "./constants/led-rules.constant";
import { isFirmwareFeatureSupported } from "./constants/firmware.constant";
import { evaluateRuleGroup } from "./evaluate-bin";
import type { PlayingCard } from "./interfaces/card.interface";
import type { SorterIdleCommandLink } from "./interfaces/devices.interface";
import type {
  LedEffectLevelsStep,
  LedRule,
  LedRuleEvent,
  LedRuleStep,
  SorterLedFlash,
} from "./interfaces/led-rules.interface";
import type { FieldMeta } from "./interfaces/sort-bins.interface";
import { clampSorterLedBrightness } from "./sorter-leds";

export function ledRuleHasLights(rule: Pick<LedRule, "steps">): boolean {
  return rule.steps.length > 0;
}

export function ledRuleHasSound(rule: Pick<LedRule, "soundClipGuid">): boolean {
  return !!rule.soundClipGuid;
}

function cardRuleMatches(
  rule: LedRule,
  card: PlayingCard,
  gameGuid: string | null | undefined,
  fields: FieldMeta[],
): boolean {
  return (
    rule.isEnabled &&
    rule.trigger === "card" &&
    rule.gameGuid === gameGuid &&
    !!rule.rules &&
    evaluateRuleGroup(card, rule.rules, fields)
  );
}

function eventRuleMatches(rule: LedRule, event: LedRuleEvent): boolean {
  return rule.isEnabled && rule.trigger === "event" && rule.event === event;
}

export function selectCardLedRule(
  card: PlayingCard,
  rules: readonly LedRule[],
  gameGuid: string | null | undefined,
  fields: FieldMeta[],
): LedRule | null {
  return (
    rules.find(
      (rule) => ledRuleHasLights(rule) && cardRuleMatches(rule, card, gameGuid, fields),
    ) ?? null
  );
}

export function selectEventLedRule(
  event: LedRuleEvent,
  rules: readonly LedRule[],
): LedRule | null {
  return (
    rules.find((rule) => ledRuleHasLights(rule) && eventRuleMatches(rule, event)) ?? null
  );
}

export function selectCardRuleSound(
  card: PlayingCard,
  rules: readonly LedRule[],
  gameGuid: string | null | undefined,
  fields: FieldMeta[],
): string | null {
  return (
    rules.find(
      (rule) => ledRuleHasSound(rule) && cardRuleMatches(rule, card, gameGuid, fields),
    )?.soundClipGuid ?? null
  );
}

export function selectEventRuleSound(
  event: LedRuleEvent,
  rules: readonly LedRule[],
): string | null {
  return (
    rules.find((rule) => ledRuleHasSound(rule) && eventRuleMatches(rule, event))
      ?.soundClipGuid ?? null
  );
}

export function isEventLedRuleShadowed(
  rule: LedRule,
  orderedRules: readonly LedRule[],
  isRuleEnabled: (rule: LedRule) => boolean,
): boolean {
  if (rule.trigger !== "event" || !isRuleEnabled(rule)) return false;
  const earlier = orderedRules
    .slice(0, orderedRules.findIndex((other) => other.guid === rule.guid))
    .filter(
      (other) =>
        other.trigger === "event" && other.event === rule.event && isRuleEnabled(other),
    );
  const lightsCovered = !ledRuleHasLights(rule) || earlier.some(ledRuleHasLights);
  const soundCovered = !ledRuleHasSound(rule) || earlier.some(ledRuleHasSound);
  return earlier.length > 0 && lightsCovered && soundCovered;
}

export function ledRuleFlash(
  rule: Pick<LedRule, "steps">,
  brightness: number,
): SorterLedFlash {
  return { steps: rule.steps, brightness: clampSorterLedBrightness(brightness) };
}

export function ledPixelMask(leds: readonly number[]): number {
  return leds.reduce(
    (mask, pixel) =>
      Number.isInteger(pixel) && pixel >= 0 && pixel < LED_RULE_PIXEL_COUNT
        ? mask | (1 << pixel)
        : mask,
    0,
  );
}

export function ledRuleTotalDurationMs(steps: readonly LedRuleStep[]): number {
  return steps.reduce((total, step) => total + step.durationMs, 0);
}

function hexDigits(value: number, length: number): string {
  return value.toString(16).padStart(length, "0");
}

export function ledEffectStepHex(step: LedEffectLevelsStep): string {
  return [
    hexDigits(ledPixelMask(step.leds), 4),
    hexDigits(LED_RULE_EFFECTS.indexOf(step.effect), 1),
    hexDigits(step.levels.red, 2),
    hexDigits(step.levels.green, 2),
    hexDigits(step.levels.blue, 2),
    hexDigits(step.levels.white, 2),
    hexDigits(step.durationMs, 4),
  ].join("");
}

export function ledEffectStepsHex(steps: readonly LedRuleStep[]): string {
  return steps
    .map((step) =>
      ledEffectStepHex({
        leds: step.leds,
        effect: step.effect,
        levels: LED_RULE_COLOR_LEVELS[step.color],
        durationMs: step.durationMs,
      }),
    )
    .join("");
}

export function ledEffectCommand(flash: SorterLedFlash) {
  return {
    ledEffect: { brightness: flash.brightness, steps: ledEffectStepsHex(flash.steps) },
  };
}

export function supportsSorterLedEffects(
  firmwareVersion: string | null | undefined,
): boolean {
  return isFirmwareFeatureSupported(firmwareVersion, "ledEffects");
}

export async function playSorterLedFlash(
  link: SorterIdleCommandLink,
  firmwareVersion: string | null | undefined,
  flash: SorterLedFlash,
): Promise<boolean> {
  if (!supportsSorterLedEffects(firmwareVersion)) return false;
  const reply = await link.runWhenIdle(() => link.sendParsed(ledEffectCommand(flash)));
  return reply?.status === "ok";
}
