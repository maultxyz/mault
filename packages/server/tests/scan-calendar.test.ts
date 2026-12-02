import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildScanCalendar,
  moveScanCalendarSelection,
  SCAN_CALENDAR_DAYS,
  SCAN_CALENDAR_LEVEL_COUNT,
  SCAN_CALENDAR_WEEKS,
  scanCalendarLevel,
  type OrgOverviewDay,
} from "@magic-vault/shared";

function daysEndingOn(lastDate: string, length: number, countOf: (index: number) => number): OrgOverviewDay[] {
  const last = Date.parse(`${lastDate}T00:00:00Z`);
  return Array.from({ length }, (_, index) => ({
    date: new Date(last - (length - 1 - index) * 86_400_000).toISOString().slice(0, 10),
    count: countOf(index),
  }));
}

test("scan calendar ends with today's week and starts each week on Sunday", () => {
  const days = daysEndingOn("2026-12-01", SCAN_CALENDAR_DAYS, () => 1);
  const calendar = buildScanCalendar(days);

  assert.equal(calendar.weeks.length, SCAN_CALENDAR_WEEKS);
  assert.ok(calendar.weeks.slice(0, -1).every((week) => week.length === 7));
  assert.equal(calendar.weeks[0][0]?.date, "2025-11-30");
  const lastWeek = calendar.weeks[calendar.weeks.length - 1];
  assert.deepEqual(lastWeek.map((cell) => cell?.date), ["2026-11-29", "2026-11-30", "2026-12-01"]);
});

test("scan calendar levels scale against the busiest day", () => {
  assert.equal(scanCalendarLevel(0, 10), 0);
  assert.equal(scanCalendarLevel(1, 100), 1);
  assert.equal(scanCalendarLevel(100, 100), SCAN_CALENDAR_LEVEL_COUNT);

  const days = daysEndingOn("2026-12-01", 30, (index) => (index === 10 ? 40 : index % 2));
  const calendar = buildScanCalendar(days);
  assert.equal(calendar.busiestDay?.count, 40);
  assert.equal(calendar.totalScans, 40 + days.filter((day) => day.count === 1).length);
});

test("scan calendar labels each month once without crowding", () => {
  const calendar = buildScanCalendar(daysEndingOn("2026-12-01", SCAN_CALENDAR_DAYS, () => 0));
  const months = calendar.monthLabels.map((label) => label.date.slice(0, 7));

  assert.equal(new Set(months).size, months.length);
  assert.ok(
    calendar.monthLabels.every(
      (label, index) => index === 0 || label.weekIndex - calendar.monthLabels[index - 1].weekIndex >= 3,
    ),
  );
  assert.equal(calendar.busiestDay, null);
});

test("an empty history gives an empty calendar", () => {
  assert.deepEqual(buildScanCalendar([]), { weeks: [], monthLabels: [], totalScans: 0, busiestDay: null });
});

test("keyboard moves stay on days that exist", () => {
  const calendar = buildScanCalendar(daysEndingOn("2026-12-01", SCAN_CALENDAR_DAYS, () => 0));
  const lastWeekIndex = calendar.weeks.length - 1;

  assert.deepEqual(
    moveScanCalendarSelection(calendar, { weekIndex: lastWeekIndex - 1, weekday: 6 }, { weeks: 1, days: 0 }),
    { weekIndex: lastWeekIndex, weekday: 2 },
  );
  assert.deepEqual(
    moveScanCalendarSelection(calendar, { weekIndex: 0, weekday: 0 }, { weeks: -1, days: -1 }),
    { weekIndex: 0, weekday: 0 },
  );
});
