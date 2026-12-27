import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EMPTY_ORG_EVENT_DETAILS,
  calendarMonthWeeks,
  addCalendarMonths,
  formatOrgEventTimeRange,
  isOrgEventFinished,
  isOrgEventOccurrenceOver,
  orgEventFormSchema,
  orgEventOccurrences,
  orgEventToFormValues,
  upcomingOrgEventOccurrences,
  type OrgEvent,
} from "@magic-vault/shared";
import { toOrgEventValues } from "../src/lib/org-events";

const event = (overrides: Partial<OrgEvent> = {}): OrgEvent => ({
  guid: "g",
  kind: "tournament",
  endsOn: null,
  details: EMPTY_ORG_EVENT_DETAILS,
  title: "Friday draft",
  description: "",
  location: "",
  url: null,
  startsOn: "2027-01-01",
  startTime: "18:30",
  endTime: "22:00",
  timeZone: "Europe/Berlin",
  repeats: "none",
  repeatsUntil: null,
  ...overrides,
});
const days = (overrides: Partial<OrgEvent>, from: string, to: string) =>
  orgEventOccurrences([event(overrides)], from, to).map(({ day }) => day);

test("events repeat weekly, every two weeks and until their last day", () => {
  assert.deepEqual(days({}, "2027-01-01", "2027-02-28"), ["2027-01-01"]);
  assert.deepEqual(days({ repeats: "weekly", repeatsUntil: "2027-01-15" }, "2026-12-01", "2027-02-28"), [
    "2027-01-01",
    "2027-01-08",
    "2027-01-15",
  ]);
  assert.deepEqual(days({ repeats: "biweekly" }, "2027-01-02", "2027-02-01"), ["2027-01-15", "2027-01-29"]);
});

test("monthly events keep their weekday, and a fifth week means the last one", () => {
  assert.deepEqual(days({ startsOn: "2027-01-09", repeats: "monthly" }, "2027-01-01", "2027-04-30"), [
    "2027-01-09",
    "2027-02-13",
    "2027-03-13",
    "2027-04-10",
  ]);
  assert.deepEqual(days({ startsOn: "2027-01-29", repeats: "monthly" }, "2027-01-01", "2027-04-30"), [
    "2027-01-29",
    "2027-02-26",
    "2027-03-26",
    "2027-04-30",
  ]);
});

test("weekly events stay on their weekday across a clock change", () => {
  assert.deepEqual(days({ startsOn: "2027-03-26", repeats: "weekly" }, "2027-03-26", "2027-04-09"), [
    "2027-03-26",
    "2027-04-02",
    "2027-04-09",
  ]);
});

test("an event is over in its own time zone, also when it ends after midnight", () => {
  const occurrence = { event: event(), day: "2027-01-01" };
  assert.equal(isOrgEventOccurrenceOver(occurrence, new Date("2027-01-01T20:59:00Z")), false);
  assert.equal(isOrgEventOccurrenceOver(occurrence, new Date("2027-01-01T21:00:00Z")), true);
  const late = { event: event({ endTime: "01:00" }), day: "2027-01-01" };
  assert.equal(isOrgEventOccurrenceOver(late, new Date("2027-01-01T23:59:00Z")), false);
  assert.equal(isOrgEventOccurrenceOver(late, new Date("2027-01-02T00:00:00Z")), true);
  const allDay = { event: event({ startTime: null, endTime: null, timeZone: "America/Los_Angeles" }), day: "2027-01-01" };
  assert.equal(isOrgEventOccurrenceOver(allDay, new Date("2027-01-02T07:59:00Z")), false);
  assert.equal(isOrgEventOccurrenceOver(allDay, new Date("2027-01-02T08:00:00Z")), true);
});

test("upcoming events are sorted and leave out finished ones", () => {
  const now = new Date("2027-01-08T12:00:00Z");
  const events = [
    event({ title: "Weekly", repeats: "weekly" }),
    event({ title: "Past" }),
    event({ title: "Morning", startsOn: "2027-01-08", startTime: "09:00", endTime: "10:00" }),
    event({ title: "Sealed", startsOn: "2027-01-09" }),
  ];
  assert.deepEqual(
    upcomingOrgEventOccurrences(events, now, 3).map(({ event: { title }, day }) => [title, day]),
    [["Weekly", "2027-01-08"], ["Sealed", "2027-01-09"], ["Weekly", "2027-01-15"]],
  );
  assert.deepEqual(events.map((candidate) => isOrgEventFinished(candidate, now)), [false, true, true, false]);
  assert.equal(isOrgEventFinished(event({ repeats: "weekly", repeatsUntil: "2027-01-07" }), now), true);
});

test("month grids start on the chosen weekday and cover every day once", () => {
  const weeks = calendarMonthWeeks("2027-02", 1);
  assert.equal(weeks.length, 4);
  assert.equal(weeks[0][0], "2027-02-01");
  assert.deepEqual(calendarMonthWeeks("2027-01", 0)[0], [null, null, null, null, null, "2027-01-01", "2027-01-02"]);
  assert.equal(calendarMonthWeeks("2028-02", 0).flat().filter(Boolean).length, 29);
  assert.equal(addCalendarMonths("2027-01", -1), "2026-12");
  assert.equal(addCalendarMonths("2027-12", 1), "2028-01");
});

test("times are shown as the shop entered them", () => {
  assert.match(formatOrgEventTimeRange(event(), "de")!, /18:30.*22:00/);
  assert.equal(formatOrgEventTimeRange(event({ startTime: null, endTime: null }), "en"), null);
});

test("the form accepts a plain event and stores empty fields as null", () => {
  const values = orgEventToFormValues(null, { day: "2027-01-01", timeZone: "Europe/Berlin" });
  const parsed = orgEventFormSchema.parse({ ...values, title: " Draft ", url: "example.com/draft", repeatsUntil: "2027-02-01" });
  assert.deepEqual(toOrgEventValues(parsed), {
    kind: "tournament",
    endsOn: null,
    details: EMPTY_ORG_EVENT_DETAILS,
    title: "Draft",
    description: "",
    location: "",
    url: "https://example.com/draft",
    startsOn: "2027-01-01",
    startTime: null,
    endTime: null,
    timeZone: "Europe/Berlin",
    repeats: "none",
    repeatsUntil: null,
  });
});

test("a card show spans its days, counts once in the upcoming list and never repeats", () => {
  const show = event({ kind: "convention", startsOn: "2027-01-08", endsOn: "2027-01-10" });
  assert.deepEqual(days(show, "2027-01-01", "2027-01-31"), ["2027-01-08", "2027-01-09", "2027-01-10"]);
  const now = new Date("2027-01-09T12:00:00Z");
  assert.deepEqual(upcomingOrgEventOccurrences([show], now, 5).map(({ day }) => day), ["2027-01-09"]);
  assert.equal(isOrgEventFinished(show, now), false);
  assert.equal(isOrgEventFinished(show, new Date("2027-01-10T22:00:00Z")), true);
  const input = orgEventFormSchema.parse({ ...orgEventToFormValues(show, { day: "", timeZone: "" }), repeats: "weekly" });
  assert.equal(toOrgEventValues(input).repeats, "none");
});

test("only the fields of the chosen kind are stored", () => {
  const values = {
    ...orgEventToFormValues(event(), { day: "", timeZone: "" }),
    format: "Modern",
    entryFee: "$15",
    prizes: "Booster box",
    maxPlayers: "32",
    booth: "214",
    activities: ["buying" as const, "selling" as const],
  };
  const stored = (kind: OrgEvent["kind"]) => toOrgEventValues(orgEventFormSchema.parse({ ...values, kind })).details;
  assert.deepEqual(stored("tournament"), { ...EMPTY_ORG_EVENT_DETAILS, format: "Modern", entryFee: "$15", prizes: "Booster box", maxPlayers: 32 });
  assert.deepEqual(stored("convention"), { ...EMPTY_ORG_EVENT_DETAILS, entryFee: "$15", booth: "214", activities: ["selling", "buying"] });
});

test("the form refuses broken dates, times and links", () => {
  const valid = { ...orgEventToFormValues(event(), { day: "", timeZone: "" }), url: "" };
  const refuses = (change: object) => assert.equal(orgEventFormSchema.safeParse({ ...valid, ...change }).success, false);
  assert.equal(orgEventFormSchema.safeParse(valid).success, true);
  refuses({ title: " " });
  refuses({ maxPlayers: "0" });
  refuses({ endsOn: "2026-12-31" });
  refuses({ endsOn: "2027-03-01" });
  refuses({ startsOn: "2027-02-30" });
  refuses({ startsOn: "" });
  refuses({ startTime: "25:00" });
  refuses({ startTime: "" });
  refuses({ url: "javascript:alert(1)" });
  refuses({ timeZone: "Mars/Base" });
  refuses({ repeats: "weekly", repeatsUntil: "2026-12-31" });
});
