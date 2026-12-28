import {
  DEFAULT_PRIMARY_COLOR_MIN_CONTRAST_RATIO,
  DEFAULT_PRIMARY_COLOR_VALUE,
  MIN_TEXT_CONTRAST_RATIO,
  ORG_THEME_COLORS,
} from "@magic-vault/shared";
import { describe, expect, it } from "vitest";

function relativeLuminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  const [red, green, blue] = [value >> 16, (value >> 8) & 0xff, value & 0xff].map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("org theme colors", () => {
  it.each(ORG_THEME_COLORS)("$name keeps button labels readable", (color) => {
    expect(contrastRatio(color.value, color.fg)).toBeGreaterThanOrEqual(
      color.value === DEFAULT_PRIMARY_COLOR_VALUE
        ? DEFAULT_PRIMARY_COLOR_MIN_CONTRAST_RATIO
        : MIN_TEXT_CONTRAST_RATIO,
    );
  });

  it("uses the Indigo swatch as the default primary", () => {
    expect(ORG_THEME_COLORS.find((color) => color.name === "Indigo")?.value).toBe(DEFAULT_PRIMARY_COLOR_VALUE);
  });
});
