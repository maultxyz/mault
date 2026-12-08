import { describe, expect, it } from "vitest";
import {
  SCAN_GIFT_REVEAL_THEMES,
  SEASONAL_ACCENT_SPRITES,
  SEASONAL_THEMES,
  seasonalThemeForPreference,
  seasonalThemeOf,
} from "@magic-vault/shared";
import { SEASONAL_GARLANDS } from "@/lib/constants/seasonal";

describe("seasonalThemeOf", () => {
  it.each([
    [new Date(2026, 11, 8), "christmas"],
    [new Date(2026, 11, 26), "christmas"],
    [new Date(2026, 11, 28), "newYear"],
    [new Date(2027, 0, 7), "newYear"],
    [new Date(2027, 0, 12), null],
    [new Date(2027, 1, 3), "lunarNewYear"],
    [new Date(2027, 1, 13), "valentines"],
    [new Date(2027, 2, 15), "stPatricks"],
    [new Date(2027, 2, 27), "easter"],
    [new Date(2027, 2, 29), "easter"],
    [new Date(2027, 2, 30), null],
    [new Date(2027, 6, 1), "independenceDay"],
    [new Date(2027, 8, 1), "birthday"],
    [new Date(2027, 8, 30), "birthday"],
    [new Date(2027, 9, 1), "halloween"],
    [new Date(2027, 9, 12), "halloween"],
    [new Date(2027, 10, 1), "thanksgiving"],
    [new Date(2027, 10, 25), "thanksgiving"],
    [new Date(2027, 11, 3), "christmas"],
  ])("picks the holiday around %s", (date, theme) => {
    expect(seasonalThemeOf(date)).toBe(theme);
  });
});

describe("seasonalThemeForPreference", () => {
  it("follows the chosen holiday, the date on automatic and nothing when off", () => {
    const midJanuary = new Date(2027, 0, 15);
    expect(seasonalThemeForPreference("halloween", midJanuary)).toBe("halloween");
    expect(seasonalThemeForPreference("auto", midJanuary)).toBeNull();
    expect(seasonalThemeForPreference("auto", new Date(2027, 9, 20))).toBe("halloween");
    expect(seasonalThemeForPreference("off", new Date(2027, 9, 20))).toBeNull();
  });
});

describe("seasonal pixel art", () => {
  it.each(SEASONAL_THEMES)("draws %s from known colors on a regular grid", (theme) => {
    const { segments } = SEASONAL_GARLANDS[theme];
    const reveal = SCAN_GIFT_REVEAL_THEMES[theme];
    const sprites = [...segments, SEASONAL_ACCENT_SPRITES[theme], reveal.paper, reveal.topper, reveal.sparkle];
    for (const sprite of sprites) {
      const width = sprite.rows[0].length;
      for (const row of sprite.rows) {
        expect(row).toHaveLength(width);
        for (const pixel of row) {
          if (pixel !== ".") expect(sprite.palette[pixel]).toBeDefined();
        }
      }
    }
    expect(new Set(segments.map((segment) => segment.rows.length)).size).toBe(1);
  });
});
