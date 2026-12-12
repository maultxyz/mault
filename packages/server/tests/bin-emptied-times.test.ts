import assert from "node:assert/strict";
import { test } from "node:test";
import {
  rememberBinsEmptiedLocally,
  storesEmptiedBinCards,
  withBinsEmptiedLocally,
} from "@magic-vault/shared";

test("a bin emptied here counts as emptied even when the server has no emptied cards", () => {
  const emptiedHere = rememberBinsEmptiedLocally(new Map(), [2], 5_000);
  const [catchAll, other] = withBinsEmptiedLocally(
    [
      { binNumber: 2, lastEmptiedAt: null },
      { binNumber: 1, lastEmptiedAt: 1_000 },
    ],
    emptiedHere,
  );
  assert.equal(catchAll.lastEmptiedAt, 5_000);
  assert.equal(other.lastEmptiedAt, 1_000);
});

test("a later server emptied time wins over an earlier local one", () => {
  const emptiedHere = rememberBinsEmptiedLocally(new Map(), [2], 5_000);
  const [bin] = withBinsEmptiedLocally([{ binNumber: 2, lastEmptiedAt: 9_000 }], emptiedHere);
  assert.equal(bin.lastEmptiedAt, 9_000);
});

test("emptying a bin again keeps its latest time", () => {
  const first = rememberBinsEmptiedLocally(new Map(), [2, 3], 5_000);
  const again = rememberBinsEmptiedLocally(first, [2], 7_000);
  assert.equal(again.get(2), 7_000);
  assert.equal(again.get(3), 5_000);
});

test("no-save and repack presets never store emptied cards in a location", () => {
  assert.equal(storesEmptiedBinCards({ isRepackMode: false, skipSaving: false }), true);
  assert.equal(storesEmptiedBinCards({ isRepackMode: false, skipSaving: true }), false);
  assert.equal(storesEmptiedBinCards({ isRepackMode: true, skipSaving: false }), false);
  assert.equal(storesEmptiedBinCards(null), true);
});
