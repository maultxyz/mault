import {
  SCAN_CALENDAR_DAYS_PER_WEEK,
  SCAN_CALENDAR_LEVEL_COUNT,
  SCAN_CALENDAR_MIN_WEEKS_BETWEEN_MONTH_LABELS,
  SCAN_CALENDAR_WEEKDAY_REFERENCE_SUNDAY,
  SCAN_CALENDAR_WEEKS,
} from "./constants/org-overview.constant";
import type {
  OrgOverviewDay,
  ScanCalendar,
  ScanCalendarCell,
  ScanCalendarMonthLabel,
  ScanCalendarPosition,
} from "./interfaces/org-overview.interface";

function utcWeekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

function monthOf(date: string): string {
  return date.slice(0, 7);
}

export function scanCalendarLevel(count: number, busiestCount: number): number {
  if (count <= 0 || busiestCount <= 0) return 0;
  return Math.min(
    SCAN_CALENDAR_LEVEL_COUNT,
    Math.max(1, Math.ceil((count / busiestCount) * SCAN_CALENDAR_LEVEL_COUNT)),
  );
}

export function buildScanCalendar(days: OrgOverviewDay[]): ScanCalendar {
  const lastDay = days[days.length - 1];
  if (!lastDay) return { weeks: [], monthLabels: [], totalScans: 0, busiestDay: null };

  const shownDayCount = Math.min(
    days.length,
    (SCAN_CALENDAR_WEEKS - 1) * SCAN_CALENDAR_DAYS_PER_WEEK + utcWeekdayOf(lastDay.date) + 1,
  );
  const shownDays = days.slice(days.length - shownDayCount);
  const busiestCount = Math.max(0, ...shownDays.map((day) => day.count));
  const cells: ScanCalendarCell[] = shownDays.map((day) => ({
    date: day.date,
    count: day.count,
    level: scanCalendarLevel(day.count, busiestCount),
  }));

  const weeks: (ScanCalendarCell | null)[][] = [];
  let week: (ScanCalendarCell | null)[] = Array.from(
    { length: utcWeekdayOf(cells[0].date) },
    () => null,
  );
  for (const cell of cells) {
    week.push(cell);
    if (week.length === SCAN_CALENDAR_DAYS_PER_WEEK) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length > 0) weeks.push(week);

  const monthLabels: ScanCalendarMonthLabel[] = [];
  weeks.forEach((weekCells, weekIndex) => {
    const firstDate = weekCells.find((cell) => cell != null)?.date;
    if (!firstDate) return;
    const previousLabel = monthLabels[monthLabels.length - 1];
    if (previousLabel && monthOf(previousLabel.date) === monthOf(firstDate)) return;
    if (
      previousLabel &&
      weekIndex - previousLabel.weekIndex < SCAN_CALENDAR_MIN_WEEKS_BETWEEN_MONTH_LABELS
    ) {
      monthLabels.pop();
    }
    monthLabels.push({ weekIndex, date: firstDate });
  });

  const busiestDay =
    busiestCount > 0 ? (cells.find((cell) => cell.count === busiestCount) ?? null) : null;
  return {
    weeks,
    monthLabels,
    totalScans: cells.reduce((sum, cell) => sum + cell.count, 0),
    busiestDay,
  };
}

export function formatScanCalendarDate(
  date: string,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, { ...options, timeZone: "UTC" });
}

export function scanCalendarWeekdayLabel(weekday: number, locale: string): string {
  const reference = Date.parse(`${SCAN_CALENDAR_WEEKDAY_REFERENCE_SUNDAY}T00:00:00Z`);
  return new Date(reference + weekday * 86_400_000).toLocaleDateString(locale, {
    weekday: "short",
    timeZone: "UTC",
  });
}

export function moveScanCalendarSelection(
  calendar: ScanCalendar,
  from: ScanCalendarPosition,
  delta: { weeks: number; days: number },
): ScanCalendarPosition {
  const weekIndex = Math.max(0, Math.min(calendar.weeks.length - 1, from.weekIndex + delta.weeks));
  const weekday = Math.max(0, Math.min(SCAN_CALENDAR_DAYS_PER_WEEK - 1, from.weekday + delta.days));
  const week = calendar.weeks[weekIndex];
  if (week?.[weekday]) return { weekIndex, weekday };
  const filled = week?.map((cell, index) => (cell ? index : -1)).filter((index) => index >= 0) ?? [];
  if (filled.length === 0) return from;
  const nearest = filled.reduce((best, index) =>
    Math.abs(index - weekday) < Math.abs(best - weekday) ? index : best,
  );
  return { weekIndex, weekday: nearest };
}
