import assert from "node:assert/strict";
import { test } from "node:test";
import {
  batchDividerPages,
  batchDividerTextLines,
  binFillPercent,
  binLevelStatus,
  buildWrappedSlides,
  hasWrappedStory,
  wrappedSlideCountTarget,
  createUnmatchedRateTracker,
  fixCollectionCsvRow,
  LABEL_SHEET_TEMPLATES,
  planBatchDividers,
  storageLabelLayout,
  summarizeBinLevels,
  summarizeScanSessionRecap,
  type BinFillLevel,
  type CollectionCsvImportRow,
  type PlayingCard,
  type ScanSessionRecapEntry,
} from "@magic-vault/shared";

const card = (name: string, setName = "Alpha") =>
  ({ id: name, name, set: "lea", setName, collectorNumber: "7", rarity: "common", colorIdentity: ["R"] }) as PlayingCard;

const scan = (scannedAt: number, scannedCard: PlayingCard | null, saveState = "saved") =>
  ({ scannedAt, card: scannedCard, saveState }) as ScanSessionRecapEntry;

const describeRarity = (rarity: string) => ({ label: rarity, bg: "#000000" });

test("summarizeScanSessionRecap leaves out removed scans and long breaks", () => {
  const recap = summarizeScanSessionRecap(
    [
      scan(0, card("Bolt")),
      scan(10_000, card("Bolt")),
      scan(20_000, null),
      scan(25_000, card("Removed"), "removed"),
      scan(30_000, card("Mox")),
      scan(3_600_000, card("Lotus")),
    ],
    (entry) => (entry.card?.name === "Lotus" ? 100 : entry.card?.name === "Mox" ? null : 2),
    describeRarity,
  );
  assert.equal(recap.scanCount, 5);
  assert.equal(recap.unmatchedCount, 1);
  assert.equal(recap.activeMs, 90_000);
  assert.equal(recap.cardsPerHour, 160);
  assert.deepEqual(
    recap.topCards.map(({ card: topCard, price }) => [topCard.name, price]),
    [
      ["Lotus", 100],
      ["Bolt", 2],
      ["Bolt", 2],
    ],
  );
  assert.equal(recap.stats?.totalValue, 104);
  assert.equal(recap.stats?.uniqueCount, 3);
  assert.deepEqual(recap.stats?.sets, [{ name: "Alpha", count: 4 }]);
});

test("a session with only unmatched scans has no stats and a two slide summary", () => {
  const recap = summarizeScanSessionRecap([scan(0, null)], () => null, describeRarity);
  assert.equal(recap.stats, null);
  assert.equal(recap.cardsPerHour, null);
  assert.deepEqual(
    buildWrappedSlides(recap.stats, recap.activeMs, recap.scanCount).map((slide) => slide.type),
    ["intro", "outro"],
  );
});

test("the unmatched rate tracker warns once per cooldown and only after enough scans", () => {
  const tracker = createUnmatchedRateTracker();
  const recordScans = (count: number, now: number) =>
    Array.from({ length: count }, () => tracker.record(false, now)).filter(Boolean).length;
  assert.equal(recordScans(9, 0), 0);
  assert.equal(recordScans(1, 0), 1);
  assert.equal(recordScans(20, 1_000), 0);
  assert.equal(recordScans(1, 31 * 60 * 1000), 1);
});

test("the unmatched rate tracker stays quiet while most scans match", () => {
  const tracker = createUnmatchedRateTracker();
  const warnings = Array.from({ length: 40 }, (_, index) => tracker.record(index % 5 !== 0, 0));
  assert.equal(warnings.includes(true), false);
});

test("fixCollectionCsvRow replaces only the chosen row's card", () => {
  const rows = [
    { lineNumber: 2, name: "Bolt", quantity: 3 },
    { lineNumber: 3, name: "Boltt", quantity: 1, catalogId: null },
  ] as CollectionCsvImportRow[];
  const fixed = fixCollectionCsvRow(rows, 3, card("Lightning Bolt"));
  assert.equal(fixed[0], rows[0]);
  assert.equal(fixed[1].name, "Lightning Bolt");
  assert.equal(fixed[1].catalogId, "Lightning Bolt");
  assert.equal(fixed[1].setCode, "lea");
  assert.equal(fixed[1].quantity, 1);
});

test("bin levels report the fullest bin and how many need emptying", () => {
  const level = (binNumber: number, count: number, capacity: number | null): BinFillLevel => ({
    binNumber,
    count,
    capacity,
    percent: binFillPercent(count, capacity),
  });
  const levels = [level(1, 7, 10), level(2, 95, 100), level(3, 500, null), level(4, 1, 100)];
  assert.deepEqual(levels.map(binLevelStatus), ["warning", "full", "normal", "normal"]);
  const summary = summarizeBinLevels(levels);
  assert.equal(summary.fullest?.binNumber, 2);
  assert.equal(summary.needsEmptying, 2);
  assert.equal(summary.totalCards, 603);
});

test("batch dividers fill pages in order and keep their text on the tab", () => {
  const { dividers } = planBatchDividers([], ["A", "B", "C", "D", "E", "F", "G"].join("\n"));
  const pages = batchDividerPages(dividers);
  assert.deepEqual(
    pages.map((page) => page.placements.length),
    [6, 1],
  );
  assert.deepEqual(pages[0].placements[0].left, pages[1].placements[0].left);
  const lines = batchDividerTextLines(
    { kind: "batch", key: "a", locationName: "Box", batch: 2, firstSlot: "2-1", lastSlot: "2-50" },
    true,
    { batchTitle: (batch) => `Batch ${batch}`, slotRange: (first, last) => `${first} to ${last}` },
  );
  assert.deepEqual(
    lines.map((line) => line.text),
    ["Batch 2", "Box", "2-1 to 2-50"],
  );
  assert.ok(lines.at(-1)!.baseline < 20);
});

test("storage labels keep the code and text inside every label size", () => {
  for (const template of Object.values(LABEL_SHEET_TEMPLATES)) {
    const layout = storageLabelLayout(template, "A very long storage location name", 33);
    assert.ok(layout.qrTop >= 0);
    assert.ok(layout.textLeft + layout.textWidth <= template.labelWidth);
    assert.ok(layout.nameFontSize > 0);
  }
});

test("a session summary has a story only while session recaps are on", () => {
  assert.equal(hasWrappedStory(buildWrappedSlides(null, 0, 0, false)), false);
  assert.equal(hasWrappedStory(buildWrappedSlides(null, 0, 0, true)), true);
});

test("recap slides count up to their own figure", () => {
  assert.equal(wrappedSlideCountTarget({ key: "total", type: "total", count: 42 }), 42);
  assert.equal(wrappedSlideCountTarget({ key: "speed", type: "speed", cardsPerHour: null, elapsedMs: 0 }), 0);
  assert.equal(wrappedSlideCountTarget({ key: "intro", type: "intro" }), 0);
});
