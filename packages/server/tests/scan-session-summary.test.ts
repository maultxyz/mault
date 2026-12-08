import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canFixScanInPlace,
  scanPanelAlternatives,
  summarizeScanSession,
  type ScanSaveState,
} from "@magic-vault/shared";

const entry = (saveState: ScanSaveState, price: number | null, isMatched = true) => ({
  saveState,
  price,
  isMatched,
});

test("summarizeScanSession counts kept scans and sums only saved matched prices", () => {
  const summary = summarizeScanSession(
    [
      entry("saved", 2.5),
      entry("saving", 1),
      entry("queued", 4),
      entry("failed", 100),
      entry("notSaved", 50),
      entry("removed", 9),
      entry("saved", null, false),
      entry("saved", null),
    ],
    (scan) => scan.price,
  );
  assert.deepEqual(summary, { count: 7, value: 7.5 });
});

test("summarizeScanSession has no value when nothing is priced", () => {
  const summary = summarizeScanSession([entry("saved", null)], (scan) => scan.price);
  assert.equal(summary.value, null);
  assert.equal(summary.count, 1);
});

test("scanPanelAlternatives drops the matched printing, duplicates and extras", () => {
  const picked = scanPanelAlternatives(
    { id: "a", lang: "en" },
    [
      { id: "a", lang: "en" },
      { id: "b", lang: "en" },
      { id: "b", lang: "en" },
      { id: "a", lang: "de" },
      { id: "c", lang: "en" },
      { id: "d", lang: "en" },
    ],
    3,
  );
  assert.deepEqual(
    picked.map((card) => `${card.id}:${card.lang}`),
    ["b:en", "a:de", "c:en"],
  );
});

test("canFixScanInPlace waits until the scan is saved", () => {
  assert.equal(canFixScanInPlace("saved"), true);
  assert.equal(canFixScanInPlace("saving"), false);
  assert.equal(canFixScanInPlace("queued"), false);
});
