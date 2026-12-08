import assert from "node:assert/strict";
import { test } from "node:test";
import type { StatsReportSnapshot } from "../src/lib/interfaces/stats";
import { statsActivityForRange, statsReportForRange } from "../src/lib/stats-report";

const snapshot: StatsReportSnapshot = {
  scope: "org",
  day: "2026-12-09",
  currency: "USD",
  totals: {
    cardCount: 40,
    uniqueCount: 30,
    totalValue: 500,
    avgValue: 12.5,
    priceableCount: 40,
    foilCount: 3,
    needsReviewCount: 2,
    correctedCount: 1,
    scansInRange: { "7d": 4, "30d": 9, "90d": 20, "1y": 40 },
    valueAddedInRange: { "7d": 40, "30d": 90, "90d": 200, "1y": 500 },
    costBasis: 0,
    costedCount: 0,
    costedValue: 0,
  },
  dailyActivity: [
    { day: "2025-12-10", count: 1, value: 10 },
    { day: "2026-11-30", count: 2, value: 20 },
    { day: "2026-12-02", count: 3, value: 30 },
    { day: "2026-12-03", count: 1, value: 5 },
    { day: "2026-12-09", count: 4, value: 40 },
  ],
  priceBuckets: [],
  topCards: [],
  collections: [
    {
      guid: "collection-1",
      name: "Binder",
      gameName: "Magic",
      cardCount: 40,
      uniqueCount: 30,
      totalValue: 500,
      avgValue: 12.5,
      scansInRange: { "7d": 4, "30d": 9, "90d": 20, "1y": 40 },
      valueAddedInRange: { "7d": 40, "30d": 90, "90d": 200, "1y": 500 },
      lastScanAt: "2026-12-09T10:00:00Z",
      needsReviewCount: 2,
      costBasis: 0,
      costedCount: 0,
      costedValue: 0,
    },
  ],
  games: [],
  breakdown: null,
};

test("stats report: one snapshot answers every range with that range's figures", () => {
  const week = statsReportForRange(snapshot, "7d");
  assert.equal(week.range, "7d");
  assert.equal(week.bucket, "day");
  assert.equal(week.totals.scansInRange, 4);
  assert.equal(week.totals.valueAddedInRange, 40);
  assert.equal(week.totals.collectionCount, 1);
  assert.equal(week.collections[0].scansInRange, 4);

  const year = statsReportForRange(snapshot, "1y");
  assert.equal(year.bucket, "week");
  assert.equal(year.totals.scansInRange, 40);
  assert.equal(year.collections[0].valueAddedInRange, 500);
  assert.equal(year.totals.cardCount, week.totals.cardCount);
});

test("stats report: daily activity lists every day of the range, empty days included", () => {
  const activity = statsActivityForRange(snapshot.dailyActivity, snapshot.day, "7d");
  assert.deepEqual(
    activity.map((bucket) => bucket.start),
    ["2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09"],
  );
  assert.deepEqual(activity[0], { start: "2026-12-03", count: 1, value: 5 });
  assert.deepEqual(activity[1], { start: "2026-12-04", count: 0, value: 0 });
  assert.deepEqual(activity[6], { start: "2026-12-09", count: 4, value: 40 });
});

test("stats report: weekly activity groups days into weeks starting on Monday", () => {
  const activity = statsActivityForRange(snapshot.dailyActivity, snapshot.day, "1y");
  assert.equal(activity[0].start, "2025-12-08");
  assert.deepEqual(activity[0], { start: "2025-12-08", count: 1, value: 10 });
  assert.equal(activity.at(-1)?.start, "2026-12-07");
  assert.deepEqual(activity.at(-1), { start: "2026-12-07", count: 4, value: 40 });
  assert.deepEqual(activity.at(-2), { start: "2026-11-30", count: 6, value: 55 });
  assert.equal(activity.length, 53);
});

test("stats report: days before the range are left out of its first week", () => {
  const activity = statsActivityForRange(
    [
      { day: "2025-12-08", count: 7, value: 70 },
      { day: "2025-12-10", count: 1, value: 10 },
    ],
    "2026-12-09",
    "1y",
  );
  assert.deepEqual(activity[0], { start: "2025-12-08", count: 1, value: 10 });
});
