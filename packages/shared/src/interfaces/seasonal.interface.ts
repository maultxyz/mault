import type { SEASONAL_DECOR_PREFERENCES, SEASONAL_THEMES } from "../constants/seasonal.constant";

export type SeasonalTheme = (typeof SEASONAL_THEMES)[number];

export type SeasonalDecorPreference = (typeof SEASONAL_DECOR_PREFERENCES)[number];

export type SeasonalHolidayDate =
  | { kind: "fixed"; monthIndex: number; day: number }
  | { kind: "easter" }
  | { kind: "lunarNewYear" }
  | { kind: "fourthThursdayOfNovember" };

export interface SeasonalHoliday {
  theme: SeasonalTheme;
  date: SeasonalHolidayDate;
  daysBefore: number;
  daysAfter: number;
}

export interface PixelSprite {
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
}

export interface PixelRun {
  x: number;
  y: number;
  width: number;
  color: string;
}

export interface PixelRuns {
  width: number;
  height: number;
  runs: PixelRun[];
}

export type PixelColorRows = (string | null)[][];

export interface ScanGiftRevealRibbon {
  color: string;
  shade: string;
}

export interface ScanGiftRevealTheme {
  paper: PixelSprite;
  ribbon: ScanGiftRevealRibbon | null;
  topper: PixelSprite;
  topperPlacement: "center" | "top";
  seam: "straight" | "zigzag";
  sparkle: PixelSprite;
  accent: string;
}

export type ScanGiftRevealSeamPoint = readonly [x: number, y: number];
