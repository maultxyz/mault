import {
  LED_RULE_ALL_PIXELS,
  LED_RULE_BLINK_PERIOD_MS,
  LED_RULE_COLOR_SWATCHES,
  LED_RULE_DEFAULT_COLOR,
  LED_RULE_DEFAULT_DURATION_MS,
  LED_RULE_DEFAULT_EFFECT,
  LED_RULE_PIXEL_PRESETS,
  LED_RULE_PULSE_PERIOD_MS,
} from "./constants/led-rules.constant";
import type {
  LedPixelPreset,
  LedRuleStep,
  LedSequenceFrame,
  LedSequencePixel,
} from "./interfaces/led-rules.interface";

export function ledPixelsForPreset(preset: LedPixelPreset): number[] {
  return preset === "all" ? [...LED_RULE_ALL_PIXELS] : [];
}

function samePixels(a: readonly number[], b: readonly number[]): boolean {
  const sorted = [...new Set(a)].sort((x, y) => x - y);
  return sorted.length === b.length && sorted.every((pixel, index) => pixel === b[index]);
}

export function ledPixelPresetOf(leds: readonly number[]): LedPixelPreset {
  return (
    LED_RULE_PIXEL_PRESETS.find(
      (preset) => preset !== "custom" && samePixels(leds, ledPixelsForPreset(preset)),
    ) ?? "custom"
  );
}

export function defaultLedRuleStep(leds: readonly number[] = LED_RULE_ALL_PIXELS): LedRuleStep {
  return {
    leds: [...leds],
    color: LED_RULE_DEFAULT_COLOR,
    effect: LED_RULE_DEFAULT_EFFECT,
    durationMs: LED_RULE_DEFAULT_DURATION_MS,
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function rgbToHex([red, green, blue]: readonly number[]): string {
  return `#${[red, green, blue]
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

function blendHex(from: string, to: string, progress: number): string {
  const start = hexToRgb(from);
  const end = hexToRgb(to);
  return rgbToHex(start.map((channel, index) => channel + (end[index] - channel) * progress));
}

function effectIntensity(effect: LedRuleStep["effect"], elapsedMs: number): number {
  if (effect === "blink") {
    return elapsedMs % LED_RULE_BLINK_PERIOD_MS < LED_RULE_BLINK_PERIOD_MS / 2 ? 1 : 0;
  }
  if (effect === "pulse") {
    const half = LED_RULE_PULSE_PERIOD_MS / 2;
    const phase = elapsedMs % LED_RULE_PULSE_PERIOD_MS;
    return (phase < half ? phase : LED_RULE_PULSE_PERIOD_MS - phase) / half;
  }
  return 1;
}

function stepPixels(
  step: LedRuleStep,
  previous: readonly LedSequencePixel[],
  elapsedMs: number,
  animate: boolean,
): LedSequencePixel[] {
  const selected = new Set(step.leds);
  const target = LED_RULE_COLOR_SWATCHES[step.color];
  const progress = step.durationMs > 0 ? Math.min(1, elapsedMs / step.durationMs) : 1;
  return LED_RULE_ALL_PIXELS.map((pixel) => {
    if (!selected.has(pixel)) return null;
    if (step.effect === "fade") {
      const from = previous[pixel]?.color ?? LED_RULE_COLOR_SWATCHES.white;
      return { color: animate ? blendHex(from, target, progress) : target, intensity: 1 };
    }
    return { color: target, intensity: animate ? effectIntensity(step.effect, elapsedMs) : 1 };
  });
}

const UNLIT_PIXELS: LedSequencePixel[] = LED_RULE_ALL_PIXELS.map(() => null);

export function ledSequenceFrameAt(
  steps: readonly LedRuleStep[],
  elapsedMs: number,
  animate = true,
): LedSequenceFrame {
  let previous = UNLIT_PIXELS;
  let stepStartMs = 0;
  for (const [index, step] of steps.entries()) {
    const stepElapsedMs = elapsedMs - stepStartMs;
    if (stepElapsedMs < step.durationMs) {
      return { stepIndex: index, pixels: stepPixels(step, previous, stepElapsedMs, animate) };
    }
    previous = stepPixels(step, previous, step.durationMs, true);
    stepStartMs += step.durationMs;
  }
  return { stepIndex: null, pixels: UNLIT_PIXELS };
}

export function ledStepStartMs(steps: readonly LedRuleStep[], stepIndex: number): number {
  return steps.slice(0, stepIndex).reduce((total, step) => total + step.durationMs, 0);
}
