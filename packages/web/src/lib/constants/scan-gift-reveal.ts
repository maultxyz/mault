import {
  SCAN_GIFT_REVEAL_UNWRAP_MS,
  SCAN_GIFT_REVEAL_WIGGLE_MS,
} from "@magic-vault/shared";

export const SCAN_GIFT_REVEAL_DEBUG_PRICE = 123.45;

export const SCAN_GIFT_WRAP_ANIMATIONS = {
  wiggle: `gift-shake ${SCAN_GIFT_REVEAL_WIGGLE_MS}ms ease-in-out both`,
  paperLeft: `gift-paper-left ${SCAN_GIFT_REVEAL_UNWRAP_MS}ms cubic-bezier(0.5, 0, 0.75, 0) both`,
  paperRight: `gift-paper-right ${SCAN_GIFT_REVEAL_UNWRAP_MS}ms cubic-bezier(0.5, 0, 0.75, 0) both`,
  bowPop: `gift-bow-pop ${Math.round(SCAN_GIFT_REVEAL_UNWRAP_MS * 0.6)}ms ease-out both`,
  glow: "gift-glow 1600ms ease-in-out infinite",
  tag: "gift-tag-in 450ms cubic-bezier(0.22, 1.4, 0.36, 1) both",
} as const;

export const SCAN_GIFT_WRAP_VARIANT_SIZES = {
  tile: {
    paperPixelSize: 3,
    topperPixelSize: 5,
    sparklePixelSize: 3,
    ribbonPx: 12,
    ribbonShadePx: 3,
    glowInset: "18px",
  },
  thumbnail: {
    paperPixelSize: 2,
    topperPixelSize: 2,
    sparklePixelSize: 2,
    ribbonPx: 6,
    ribbonShadePx: 2,
    glowInset: "6px",
  },
} as const;

export const SCAN_GIFT_WRAP_TOPPER_PLACEMENT_CLASSES = {
  center: "top-1/2 -translate-y-1/2",
  top: "top-[6%]",
} as const;

export const SCAN_GIFT_REVEAL_SPARKLES = [
  { x: -70, y: -80, delayMs: 0 },
  { x: 70, y: -85, delayMs: 60 },
  { x: -85, y: 10, delayMs: 110 },
  { x: 85, y: 0, delayMs: 30 },
  { x: -40, y: -110, delayMs: 140 },
  { x: 45, y: -112, delayMs: 80 },
] as const;
