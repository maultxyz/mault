import assert from "node:assert/strict";
import { test } from "node:test";
import { sql } from "drizzle-orm";
import type { Transaction } from "../src/db";
import { cardChangeEntries, withCardAudit } from "../src/lib/audit/card-changes";
import type {
  AuditEntry,
  AuditRecorder,
  CardAuditChain,
  CardAuditSnapshot,
} from "../src/lib/interfaces/audit";

function snapshot(overrides: Partial<CardAuditSnapshot> = {}): CardAuditSnapshot {
  return {
    id: 7,
    orgId: "org",
    cardId: "card-a",
    cardName: "Bolt",
    cardSet: "lea",
    cardCollectorNumber: "161",
    condition: "NM",
    cardmarketCondition: null,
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

function snapshotLoadingTx(loads: CardAuditSnapshot[][]): { tx: Transaction; loadCount: () => number } {
  let loadCount = 0;
  const tx = {
    select: () => ({ from: () => ({ where: async () => loads[loadCount++] }) }),
  } as unknown as Transaction;
  return { tx, loadCount: () => loadCount };
}

function collectingRecorder(entries: AuditEntry[]): AuditRecorder {
  return {
    actor: { orgId: "org", actorKind: "automatic", actorUserId: null, impersonatedByUserId: null, apiKeyGuid: null },
    record: async (entry) => void entries.push(entry),
    recordMany: async (recorded) => void entries.push(...recorded),
  };
}

test("a chained write reuses the previous write's after snapshot and records the same entries", async () => {
  const original = snapshot();
  const costed = snapshot({ acquisitionCost: 2, acquisitionCurrency: "USD" });
  const stored = snapshot({ acquisitionCost: 2, acquisitionCurrency: "USD", locationId: 9 });
  const everything = { where: sql };

  const unchainedEntries: AuditEntry[] = [];
  const unchained = snapshotLoadingTx([[original], [costed], [costed], [stored]]);
  await withCardAudit(unchained.tx, collectingRecorder(unchainedEntries), everything, async () => {});
  await withCardAudit(unchained.tx, collectingRecorder(unchainedEntries), everything, async () => {});

  const chainedEntries: AuditEntry[] = [];
  const chained = snapshotLoadingTx([[original], [costed], [stored]]);
  const sameRows: CardAuditChain = { snapshots: null };
  await withCardAudit(chained.tx, collectingRecorder(chainedEntries), everything, async () => {}, sameRows);
  await withCardAudit(chained.tx, collectingRecorder(chainedEntries), everything, async () => {}, sameRows);

  assert.equal(unchained.loadCount(), 4);
  assert.equal(chained.loadCount(), 3);
  assert.deepEqual(chainedEntries, unchainedEntries);
  assert.deepEqual(
    chainedEntries.map((entry) => entry.action),
    ["card.costChanged", "card.locationChanged"],
  );
});
