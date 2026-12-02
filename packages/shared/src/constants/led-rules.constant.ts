import type { LedRuleColor, LedRuleEffect } from "../interfaces/led-rules.interface";
import type { FirmwareLedChannel } from "../interfaces/firmware.interface";
import { LED_STRIP_COUNT, LEDS_PER_STRIP } from "./firmware.constant";

export const LED_RULE_TRIGGERS = ["card", "event"] as const;
export const LED_RULE_EVENTS = ["noMatch", "duplicate", "hopperEmpty", "attention"] as const;
export const LED_RULE_EFFECTS = ["solid", "blink", "pulse", "fade"] as const;
export const LED_RULE_COLOR_KEYS = [
  "white",
  "red",
  "orange",
  "yellow",
  "green",
  "cyan",
  "blue",
  "purple",
  "pink",
] as const;

export const LED_RULE_COLOR_LEVELS: Record<LedRuleColor, Record<FirmwareLedChannel, number>> = {
  white: { red: 0, green: 0, blue: 0, white: 255 },
  red: { red: 255, green: 0, blue: 0, white: 0 },
  orange: { red: 255, green: 80, blue: 0, white: 0 },
  yellow: { red: 255, green: 180, blue: 0, white: 0 },
  green: { red: 0, green: 255, blue: 0, white: 0 },
  cyan: { red: 0, green: 255, blue: 200, white: 0 },
  blue: { red: 0, green: 0, blue: 255, white: 0 },
  purple: { red: 140, green: 0, blue: 255, white: 0 },
  pink: { red: 255, green: 0, blue: 120, white: 0 },
};

export const LED_RULE_COLOR_SWATCHES: Record<LedRuleColor, string> = {
  white: "#f5f5f0",
  red: "#ef4444",
  orange: "#f97316",
  yellow: "#facc15",
  green: "#22c55e",
  cyan: "#22d3ee",
  blue: "#3b82f6",
  purple: "#a855f7",
  pink: "#ec4899",
};

export const LED_RULE_PIXEL_PRESETS = ["all", "custom"] as const;
export const LED_RULE_BLINK_PERIOD_MS = 400;
export const LED_RULE_PULSE_PERIOD_MS = 1_200;
export const LED_RULE_NAME_MAX_LENGTH = 80;
export const LED_RULE_DURATION_MS_MIN = 100;
export const LED_RULE_DURATION_MS_MAX = 10_000;
export const LED_RULE_DURATION_MS_STEP = 100;
export const LED_RULE_DEFAULT_DURATION_MS = 1_500;
export const LED_RULE_TOTAL_DURATION_MS_MAX = 30_000;
export const LED_RULE_STEPS_MAX = 8;
export const LED_RULE_PIXEL_COUNT = LED_STRIP_COUNT * LEDS_PER_STRIP;
export const LED_RULE_ALL_PIXELS: readonly number[] = Array.from(
  { length: LED_RULE_PIXEL_COUNT },
  (_, pixel) => pixel,
);
export const LED_RULE_DEFAULT_COLOR: LedRuleColor = "green";
export const LED_RULE_DEFAULT_EFFECT: LedRuleEffect = "blink";
