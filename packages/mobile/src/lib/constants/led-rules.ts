import type { LedRuleEvent } from "@magic-vault/shared";
import type { ScannerPauseReason } from "@/lib/interfaces/scanner";

export const LED_RULE_PAUSE_REASONS_WITHOUT_EVENT: readonly ScannerPauseReason[] = [
  "user",
  "emergency-stop",
  "sorter-disconnected",
  "deploy",
  "control-card",
];

export const LED_RULE_PAUSE_REASON_EVENTS: Partial<Record<ScannerPauseReason, LedRuleEvent>> = {
  "feeder-empty": "hopperEmpty",
  "no-match": "noMatch",
  duplicate: "duplicate",
};

export const LED_RULE_COLOR_SWATCH_SIZE = 16;

export const LED_RULE_PIXEL_DOT_SIZE = 12;

export const LED_PREVIEW_DOT_SIZE = 18;

export const LED_PREVIEW_UNLIT_OPACITY = 0.18;

export const LED_PREVIEW_MIN_LIT_OPACITY = 0.15;

export const LED_PREVIEW_FRAME_MS = 33;

export const LED_STEP_CHIP_DOT_SIZE = 10;
