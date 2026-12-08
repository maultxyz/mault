import {
  LUNAR_NEW_YEAR_DATES,
  SCAN_GIFT_REVEAL_ZIGZAG_DEPTH,
  SCAN_GIFT_REVEAL_ZIGZAG_TEETH,
  SEASONAL_DECOR_PREFERENCES,
  SEASONAL_HOLIDAYS,
} from "./constants/seasonal.constant";
import type {
  PixelColorRows,
  PixelRun,
  PixelRuns,
  PixelSprite,
  ScanGiftRevealSeamPoint,
  ScanGiftRevealTheme,
  SeasonalDecorPreference,
  SeasonalHolidayDate,
  SeasonalTheme,
} from "./interfaces/seasonal.interface";

const MILLISECONDS_PER_DAY = 86_400_000;

function dayNumberOf(year: number, monthIndex: number, day: number): number {
  return Date.UTC(year, monthIndex, day) / MILLISECONDS_PER_DAY;
}

function easterSundayDayNumber(year: number): number {
  const goldenNumber = year % 19;
  const century = Math.floor(year / 100);
  const yearOfCentury = year % 100;
  const leapCenturies = Math.floor(century / 4);
  const centuryRemainder = century % 4;
  const lunarCorrection = Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3);
  const epact = (19 * goldenNumber + century - leapCenturies - lunarCorrection + 15) % 30;
  const weekdayCorrection =
    (32 + 2 * centuryRemainder + 2 * Math.floor(yearOfCentury / 4) - epact - (yearOfCentury % 4)) % 7;
  const lateCorrection = Math.floor((goldenNumber + 11 * epact + 22 * weekdayCorrection) / 451);
  const monthAndDay = epact + weekdayCorrection - 7 * lateCorrection + 114;
  return dayNumberOf(year, Math.floor(monthAndDay / 31) - 1, (monthAndDay % 31) + 1);
}

function fourthThursdayOfNovemberDayNumber(year: number): number {
  const firstWeekday = new Date(Date.UTC(year, 10, 1)).getUTCDay();
  const firstThursday = 1 + ((4 - firstWeekday + 7) % 7);
  return dayNumberOf(year, 10, firstThursday + 21);
}

function holidayDayNumber(date: SeasonalHolidayDate, year: number): number | null {
  if (date.kind === "fixed") return dayNumberOf(year, date.monthIndex, date.day);
  if (date.kind === "easter") return easterSundayDayNumber(year);
  if (date.kind === "fourthThursdayOfNovember") return fourthThursdayOfNovemberDayNumber(year);
  const lunarNewYear = LUNAR_NEW_YEAR_DATES[year];
  return lunarNewYear ? dayNumberOf(year, lunarNewYear[0], lunarNewYear[1]) : null;
}

export function seasonalThemeOf(date: Date = new Date()): SeasonalTheme | null {
  const today = dayNumberOf(date.getFullYear(), date.getMonth(), date.getDate());
  let closest: { theme: SeasonalTheme; distance: number } | null = null;
  for (const holiday of SEASONAL_HOLIDAYS) {
    for (const year of [date.getFullYear() - 1, date.getFullYear(), date.getFullYear() + 1]) {
      const holidayDay = holidayDayNumber(holiday.date, year);
      if (holidayDay === null) continue;
      if (today < holidayDay - holiday.daysBefore || today > holidayDay + holiday.daysAfter) continue;
      const distance = Math.abs(today - holidayDay);
      if (!closest || distance < closest.distance) closest = { theme: holiday.theme, distance };
    }
  }
  return closest?.theme ?? null;
}

export function isSeasonalDecorPreference(value: unknown): value is SeasonalDecorPreference {
  return SEASONAL_DECOR_PREFERENCES.includes(value as SeasonalDecorPreference);
}

export function seasonalThemeForPreference(
  preference: SeasonalDecorPreference,
  date: Date = new Date(),
): SeasonalTheme | null {
  if (preference === "off") return null;
  if (preference === "auto") return seasonalThemeOf(date);
  return preference;
}

export function pixelColorRowsOf(sprite: PixelSprite): PixelColorRows {
  return sprite.rows.map((row) => [...row].map((pixel) => sprite.palette[pixel] ?? null));
}

export function pixelRunsOfColorRows(colorRows: PixelColorRows): PixelRuns {
  const runs: PixelRun[] = [];
  colorRows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const color = row[x];
      let width = 1;
      while (x + width < row.length && row[x + width] === color) width += 1;
      if (color) runs.push({ x, y, width, color });
      x += width;
    }
  });
  return { width: colorRows[0]?.length ?? 0, height: colorRows.length, runs };
}

export function spritePixelRuns(sprite: PixelSprite): PixelRuns {
  return pixelRunsOfColorRows(pixelColorRowsOf(sprite));
}

export function scanGiftRevealSeamPoints(seam: ScanGiftRevealTheme["seam"]): ScanGiftRevealSeamPoint[] {
  if (seam === "straight") return [[0.5, 0], [0.5, 1]];
  return Array.from({ length: SCAN_GIFT_REVEAL_ZIGZAG_TEETH + 1 }, (_, index) => [
    0.5 + (index % 2 === 0 ? -SCAN_GIFT_REVEAL_ZIGZAG_DEPTH : SCAN_GIFT_REVEAL_ZIGZAG_DEPTH),
    index / SCAN_GIFT_REVEAL_ZIGZAG_TEETH,
  ]);
}

export function scanGiftRevealHalfOutline(
  seam: ScanGiftRevealTheme["seam"],
  side: "left" | "right",
): ScanGiftRevealSeamPoint[] {
  const seamPoints = scanGiftRevealSeamPoints(seam);
  const outerX = side === "left" ? 0 : 1;
  return [[outerX, 0], ...seamPoints, [outerX, 1]];
}
