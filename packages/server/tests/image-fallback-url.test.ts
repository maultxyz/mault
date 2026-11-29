import assert from "node:assert/strict";
import { test } from "node:test";
import { fallbackImageUrl } from "../src/lib/image-fallback-url";

test("a TCGdex asset falls back to the European host with the same path", () => {
  assert.equal(
    fallbackImageUrl("https://assets.tcgdex.net/en/base/base1/58/high.webp"),
    "https://assets.eu-west.tcgdex.net/en/base/base1/58/high.webp",
  );
});

test("hosts without a fallback return null", () => {
  assert.equal(fallbackImageUrl("https://cards.scryfall.io/normal/front/a/b/card.jpg"), null);
  assert.equal(fallbackImageUrl("https://assets.eu-west.tcgdex.net/en/base/base1/58/high.webp"), null);
});
