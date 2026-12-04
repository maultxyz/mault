import assert from "node:assert/strict";
import { test } from "node:test";
import { hasAlternativeMatches } from "@magic-vault/shared";
import { withAlternativeMatchCounts } from "../src/lib/saved-cards";

const card = { id: "a", name: "Card" } as never;

test("count-only pages drop alternatives and keep how many there were", () => {
  const [withAlternatives, without] = withAlternativeMatchCounts([
    { card, alternativeMatches: [card, card] },
    { card, alternativeMatches: null },
  ]);
  assert.equal("alternativeMatches" in withAlternatives, false);
  assert.equal(withAlternatives.alternativeMatchCount, 2);
  assert.equal(without.alternativeMatchCount, 0);
  assert.equal(hasAlternativeMatches(withAlternatives), true);
  assert.equal(hasAlternativeMatches(without), false);
});

test("full alternatives still count when present", () => {
  assert.equal(hasAlternativeMatches({ alternativeMatches: [card] }), true);
  assert.equal(hasAlternativeMatches({ alternativeMatches: [], alternativeMatchCount: 3 }), false);
});
