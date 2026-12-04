import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isPendingCatalogChangeDue,
  withObservedCatalogSignature,
} from "../src/lib/card-match-reload-delay";
import {
  CARD_MATCH_INDEX_RELOAD_MAX_DELAY_MS,
  CARD_MATCH_INDEX_RELOAD_QUIET_MS,
} from "../src/lib/constants/card-search";

const MINUTE_MS = 60_000;

test("a catalog change reloads only after its signature stays the same for the quiet period", () => {
  let pending = withObservedCatalogSignature(null, "a", 0);
  assert.equal(isPendingCatalogChangeDue(pending, MINUTE_MS), false);
  pending = withObservedCatalogSignature(pending, "a", CARD_MATCH_INDEX_RELOAD_QUIET_MS);
  assert.equal(isPendingCatalogChangeDue(pending, CARD_MATCH_INDEX_RELOAD_QUIET_MS), true);
});

test("ongoing catalog writes keep postponing the reload", () => {
  let pending = withObservedCatalogSignature(null, "a", 0);
  pending = withObservedCatalogSignature(pending, "b", 4 * MINUTE_MS);
  assert.equal(isPendingCatalogChangeDue(pending, 6 * MINUTE_MS), false);
  assert.equal(pending.firstChangedAt, 0);
});

test("a long catalog backfill still reloads once the maximum delay passes", () => {
  let pending = withObservedCatalogSignature(null, "a", 0);
  for (let minute = 1; minute * MINUTE_MS < CARD_MATCH_INDEX_RELOAD_MAX_DELAY_MS; minute++) {
    pending = withObservedCatalogSignature(pending, `signature-${minute}`, minute * MINUTE_MS);
    assert.equal(isPendingCatalogChangeDue(pending, minute * MINUTE_MS), false);
  }
  pending = withObservedCatalogSignature(pending, "last", CARD_MATCH_INDEX_RELOAD_MAX_DELAY_MS);
  assert.equal(isPendingCatalogChangeDue(pending, CARD_MATCH_INDEX_RELOAD_MAX_DELAY_MS), true);
});

test("observing the same signature keeps the same pending change", () => {
  const pending = withObservedCatalogSignature(null, "a", 0);
  assert.equal(withObservedCatalogSignature(pending, "a", MINUTE_MS), pending);
});
