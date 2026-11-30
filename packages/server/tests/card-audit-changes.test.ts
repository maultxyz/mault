import assert from "node:assert/strict";
import { test } from "node:test";
import { cardChangeEntries } from "../src/lib/audit/card-changes";
import type { CardAuditSnapshot } from "../src/lib/interfaces/audit";

function snapshot(overrides: Partial<CardAuditSnapshot> = {}): CardAuditSnapshot {
  return {
    id: 7,
    orgId: "org",
    cardId: "card-a",
    cardName: "Bolt",
    cardSet: "lea",
    cardCollectorNumber: "161",
    condition: "NM",
    isFoil: false,
    foilType: null,
    language: null,
    stamp: null,
    collectionId: 1,
    locationId: null,
    binNumber: 3,
    binEmptiedAt: null,
    scannedAt: new Date("2026-11-01T10:00:00Z"),
    scannedByUserId: "user-1",
    scannedByDeviceId: 4,
    isReviewed: false,
    acquisitionCost: null,
    acquisitionCurrency: null,
    readyToListAt: null,
    marketplaceListings: {},
    ...overrides,
  };
}

test("unchanged cards record nothing", () => {
  assert.deepEqual(cardChangeEntries([snapshot()], [snapshot()]), []);
});

test("attribute edits record one entry per changed field", () => {
  const entries = cardChangeEntries(
    [snapshot()],
    [snapshot({ condition: "LP", isFoil: true, language: "ja", isReviewed: true })],
  );
  assert.deepEqual(
    entries.map((entry) => [entry.action, entry.before, entry.after]),
    [
      ["card.conditionChanged", "NM", "LP"],
      ["card.finishChanged", null, "foil"],
      ["card.languageChanged", null, "ja"],
      ["card.reviewed", null, null],
    ],
  );
  assert.ok(entries.every((entry) => entry.entityType === "collectionCard" && entry.entityId === 7));
});

test("corrections record the printing change without a separate review entry", () => {
  const entries = cardChangeEntries(
    [snapshot()],
    [snapshot({ cardId: "card-b", cardSet: "m10", cardCollectorNumber: "146", isReviewed: true })],
  );
  assert.deepEqual(
    entries.map((entry) => entry.action),
    ["card.cardChanged"],
  );
  assert.deepEqual(entries[0].after, { id: "card-b", name: "Bolt", set: "m10", number: "146" });
});

test("moves, bin emptying, cost and listings are recorded", () => {
  const before = [snapshot({ id: 1 }), snapshot({ id: 2, marketplaceListings: { tcgplayer: "2026-11-02" } })];
  const after = [
    snapshot({ id: 1, binEmptiedAt: new Date("2026-11-03T10:00:00Z"), acquisitionCost: 2, acquisitionCurrency: "USD" }),
    snapshot({ id: 2, collectionId: 5, locationId: 9, readyToListAt: new Date("2026-11-03T10:00:00Z") }),
  ];
  assert.deepEqual(
    cardChangeEntries(before, after).map((entry) => [entry.entityId, entry.action, entry.after]),
    [
      [1, "card.takenFromBin", 3],
      [1, "card.costChanged", { amount: 2, currency: "USD" }],
      [2, "card.movedCollection", 5],
      [2, "card.locationChanged", 9],
      [2, "card.readyToListChanged", true],
      [2, "card.marketplaceDelisted", "tcgplayer"],
    ],
  );
});
