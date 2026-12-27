import {
  DAYS_PER_WEEK,
  DEFAULT_ORG_EVENT_KIND,
  ORG_EVENT_ACTIVITIES,
  ORG_EVENT_KIND_FIELDS,
  ORG_EVENT_DAY_PATTERN,
  ORG_EVENT_UPCOMING_HORIZON_DAYS,
} from "./constants/org-events.constant";
import type {
  OrgEvent,
  OrgEventDetails,
  OrgEventFormValues,
  OrgEventInput,
  OrgEventKind,
  OrgEventKindField,
  OrgEventOccurrence,
} from "./interfaces/org-events.interface";

const MS_PER_DAY = 86_400_000;

function dayNumber(day: string): number {
  return Math.round(Date.parse(`${day}T00:00:00Z`) / MS_PER_DAY);
}

function dayFromNumber(number: number): string {
  return new Date(number * MS_PER_DAY).toISOString().slice(0, 10);
}

function dayOfMonth(day: string): number {
  return Number(day.slice(8, 10));
}

function daysInMonth(day: string): number {
  return new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)), 0)).getUTCDate();
}

export function isCalendarDay(value: string): boolean {
  if (!ORG_EVENT_DAY_PATTERN.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function isKnownTimeZone(timeZone: string): boolean {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function addCalendarDays(day: string, days: number): string {
  return dayFromNumber(dayNumber(day) + days);
}

export function calendarDayUtcDate(day: string, time = "00:00"): Date {
  return new Date(`${day}T${time}:00Z`);
}

export function timeZoneClock(timeZone: string, now: Date): { day: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? "";
  return {
    day: `${part("year")}-${part("month")}-${part("day")}`,
    time: `${part("hour")}:${part("minute")}`,
  };
}

function isSameWeekdayOfMonth(first: string, day: string): boolean {
  const week = Math.ceil(dayOfMonth(first) / DAYS_PER_WEEK);
  if (week <= 4) return Math.ceil(dayOfMonth(day) / DAYS_PER_WEEK) === week;
  return dayOfMonth(day) + DAYS_PER_WEEK > daysInMonth(day);
}

export function isOrgEventOn(event: OrgEvent, day: string): boolean {
  if (day === event.startsOn) return true;
  if (event.endsOn) return day > event.startsOn && day <= event.endsOn;
  if (event.repeats === "none" || day < event.startsOn) return false;
  if (event.repeatsUntil && day > event.repeatsUntil) return false;
  const daysSinceStart = dayNumber(day) - dayNumber(event.startsOn);
  if (event.repeats === "biweekly") return daysSinceStart % (2 * DAYS_PER_WEEK) === 0;
  if (daysSinceStart % DAYS_PER_WEEK !== 0) return false;
  return event.repeats === "weekly" || isSameWeekdayOfMonth(event.startsOn, day);
}

function byStartTime(a: OrgEvent, b: OrgEvent): number {
  return (a.startTime ?? "").localeCompare(b.startTime ?? "") || a.title.localeCompare(b.title);
}

export function orgEventOccurrences(
  events: readonly OrgEvent[],
  fromDay: string,
  toDay: string,
): OrgEventOccurrence[] {
  const sortedEvents = [...events].sort(byStartTime);
  const occurrences: OrgEventOccurrence[] = [];
  for (let number = dayNumber(fromDay); number <= dayNumber(toDay); number += 1) {
    const day = dayFromNumber(number);
    for (const event of sortedEvents) {
      if (isOrgEventOn(event, day)) occurrences.push({ event, day });
    }
  }
  return occurrences;
}

export function isOrgEventOccurrenceOver({ event, day }: OrgEventOccurrence, now: Date): boolean {
  const clock = timeZoneClock(event.timeZone, now);
  const { startTime, endTime } = event;
  const endsNextDay = !!startTime && !!endTime && endTime <= startTime;
  const lastDay = endsNextDay ? addCalendarDays(day, 1) : day;
  if (clock.day !== lastDay) return clock.day > lastDay;
  return !!endTime && clock.time >= endTime;
}

export function upcomingOrgEventOccurrences(
  events: readonly OrgEvent[],
  now: Date,
  limit: number,
): OrgEventOccurrence[] {
  const utcDay = now.toISOString().slice(0, 10);
  return orgEventOccurrences(
    events,
    addCalendarDays(utcDay, -2),
    addCalendarDays(utcDay, ORG_EVENT_UPCOMING_HORIZON_DAYS),
  )
    .filter((occurrence) => !isOrgEventOccurrenceOver(occurrence, now))
    .filter(
      ({ event }, index, all) =>
        !event.endsOn || all.findIndex((other) => other.event === event) === index,
    )
    .slice(0, limit);
}

export function isOrgEventFinished(event: OrgEvent, now: Date): boolean {
  if (event.repeats === "none") {
    return isOrgEventOccurrenceOver({ event, day: event.endsOn ?? event.startsOn }, now);
  }
  return upcomingOrgEventOccurrences([event], now, 1).length === 0 && !!event.repeatsUntil;
}

export function formatOrgEventDateRange(event: OrgEvent, locale: string): string | null {
  if (!event.endsOn) return null;
  const format = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return [event.startsOn, event.endsOn]
    .map((day) => format.format(calendarDayUtcDate(day)))
    .join(" – ");
}

export function hasOrgEventField(kind: OrgEventKind, field: OrgEventKindField): boolean {
  return ORG_EVENT_KIND_FIELDS[kind].includes(field);
}

export function orgEventDetailsFromInput(input: OrgEventInput): OrgEventDetails {
  const has = (field: OrgEventKindField) => hasOrgEventField(input.kind, field);
  return {
    game: has("game") ? input.game : "",
    format: has("format") ? input.format : "",
    entryFee: has("entryFee") ? input.entryFee : "",
    prizes: has("prizes") ? input.prizes : "",
    maxPlayers: has("maxPlayers") && input.maxPlayers ? Number(input.maxPlayers) : null,
    booth: has("booth") ? input.booth : "",
    activities: has("activities")
      ? ORG_EVENT_ACTIVITIES.filter((activity) => input.activities.includes(activity))
      : [],
  };
}

export function formatOrgEventTimeRange(event: OrgEvent, locale: string): string | null {
  if (!event.startTime) return null;
  const format = new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone: "UTC" });
  const formatted = (time: string) => format.format(calendarDayUtcDate(event.startsOn, time));
  return event.endTime
    ? `${formatted(event.startTime)} – ${formatted(event.endTime)}`
    : formatted(event.startTime);
}

export function calendarMonthWeeks(month: string, weekStartsOn: number): (string | null)[][] {
  const firstDay = `${month}-01`;
  const leading =
    (calendarDayUtcDate(firstDay).getUTCDay() - weekStartsOn + DAYS_PER_WEEK) % DAYS_PER_WEEK;
  const cells: (string | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth(firstDay) }, (_, index) => addCalendarDays(firstDay, index)),
  ];
  while (cells.length % DAYS_PER_WEEK !== 0) cells.push(null);
  return Array.from({ length: cells.length / DAYS_PER_WEEK }, (_, week) =>
    cells.slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK),
  );
}

export function addCalendarMonths(month: string, months: number): string {
  const date = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + months, 1));
  return date.toISOString().slice(0, 7);
}

export function orgEventToFormValues(
  event: OrgEvent | null,
  defaults: { day: string; timeZone: string },
): OrgEventFormValues {
  return {
    kind: event?.kind ?? DEFAULT_ORG_EVENT_KIND,
    endsOn: event?.endsOn ?? "",
    game: event?.details.game ?? "",
    format: event?.details.format ?? "",
    entryFee: event?.details.entryFee ?? "",
    prizes: event?.details.prizes ?? "",
    maxPlayers: event?.details.maxPlayers?.toString() ?? "",
    booth: event?.details.booth ?? "",
    activities: event?.details.activities ?? [],
    title: event?.title ?? "",
    description: event?.description ?? "",
    location: event?.location ?? "",
    url: event?.url ?? "",
    startsOn: event?.startsOn ?? defaults.day,
    startTime: event?.startTime ?? "",
    endTime: event?.endTime ?? "",
    timeZone: event?.timeZone ?? defaults.timeZone,
    repeats: event?.repeats ?? "none",
    repeatsUntil: event?.repeatsUntil ?? "",
  };
}
