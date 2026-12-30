import assert from "node:assert/strict";
import { test } from "node:test";
import { SavedBinContentScans, type BinContentCard } from "@magic-vault/shared";

function entry(scanId: string): BinContentCard {
  return { scanId, binNumber: 1, scannedAt: 0, card: { id: scanId, name: scanId } as BinContentCard["card"] };
}

function scanIds(entries: BinContentCard[]) {
  return entries.map((item) => item.scanId);
}

test("a reload drops saved cards the server no longer has", () => {
  const saved = new SavedBinContentScans();
  const merge = saved.startReload();
  const afterFirstLoad = merge([], [entry("old-1"), entry("old-2")]);
  saved.markSaved("new-1");
  const current = [entry("new-1"), ...afterFirstLoad];

  assert.deepEqual(scanIds(saved.startReload()(current, [])), []);
});

test("a reload keeps cards the server never stores or has not saved yet", () => {
  const saved = new SavedBinContentScans();
  const current = [entry("sort-only"), entry("still-saving")];

  assert.deepEqual(scanIds(saved.startReload()(current, [entry("other")])), [
    "sort-only",
    "still-saving",
    "other",
  ]);
});

test("a card saved while the reload is in flight is kept once", () => {
  const saved = new SavedBinContentScans();
  const merge = saved.startReload();
  saved.markSaved("racing");

  assert.deepEqual(scanIds(merge([entry("racing")], [])), ["racing"]);
  assert.deepEqual(scanIds(merge([entry("racing")], [entry("racing")])), ["racing"]);
  assert.deepEqual(scanIds(saved.startReload()([entry("racing")], [])), []);
});
