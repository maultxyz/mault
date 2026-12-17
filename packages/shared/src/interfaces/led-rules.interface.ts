import type {
  LED_RULE_COLOR_KEYS,
  LED_RULE_EFFECTS,
  LED_RULE_EVENTS,
  LED_RULE_PIXEL_PRESETS,
  LED_RULE_TRIGGERS,
} from "../constants/led-rules.constant";
import type { FirmwareLedChannel } from "./firmware.interface";
import type { BinRuleGroup } from "./sort-bins.interface";

export type LedRuleTrigger = (typeof LED_RULE_TRIGGERS)[number];
export type LedRuleEvent = (typeof LED_RULE_EVENTS)[number];
export type LedRuleEffect = (typeof LED_RULE_EFFECTS)[number];
export type LedRuleColor = (typeof LED_RULE_COLOR_KEYS)[number];
export type LedPixelPreset = (typeof LED_RULE_PIXEL_PRESETS)[number];

export type LedSequencePixel = { color: string; intensity: number } | null;

export interface LedSequenceFrame {
  stepIndex: number | null;
  pixels: LedSequencePixel[];
}

export interface LedRuleStep {
  leds: number[];
  color: LedRuleColor;
  effect: LedRuleEffect;
  durationMs: number;
}

export interface LedEffectLevelsStep {
  leds: readonly number[];
  effect: LedRuleEffect;
  levels: Record<FirmwareLedChannel, number>;
  durationMs: number;
}

export interface LedRule {
  guid: string;
  name: string;
  position: number;
  isEnabled: boolean;
  trigger: LedRuleTrigger;
  gameGuid: string | null;
  event: LedRuleEvent | null;
  rules: BinRuleGroup | null;
  steps: LedRuleStep[];
  soundClipGuid?: string | null;
}

export interface LedRuleInput {
  name: string;
  isEnabled: boolean;
  trigger: LedRuleTrigger;
  gameGuid: string | null;
  event: LedRuleEvent | null;
  rules: BinRuleGroup | null;
  steps: LedRuleStep[];
  soundClipGuid?: string | null;
}

export interface LedRulesImportPlan {
  inputs: LedRuleInput[];
  skippedCardRuleCount: number;
}

export interface SorterLedFlash {
  steps: LedRuleStep[];
  brightness: number;
}
