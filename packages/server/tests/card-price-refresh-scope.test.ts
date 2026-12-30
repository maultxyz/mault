import assert from "node:assert/strict";
import { test } from "node:test";
import { cardPriceRefreshScope } from "../src/lib/card-price-refresh-scope";
import type { CardSearchAdapter } from "../src/lib/interfaces/card-search";

const adapters = [
  ["mtg", { tcgplayer: { categoryId: 1 }, cardmarket: { gameId: 1 }, cardkingdom: {} }],
  ["pokemon", { tcgplayer: { categoryId: 3 }, cardmarket: { gameId: 6 } }],
  ["gundam", { tcgplayer: { categoryId: 86 } }],
  ["noprices", {}],
] as unknown as [string, CardSearchAdapter][];

const none = { tcgplayerCategoryIds: [], cardmarketGameIds: [], hasCardKingdomChanges: false, hasManapoolChanges: false };

test("no source changes refresh nothing in full", () => {
  assert.deepEqual(cardPriceRefreshScope(adapters, none), {
    gameKeysWithNewPrices: [],
    gameKeysWithoutNewPrices: ["mtg", "pokemon", "gundam", "noprices"],
  });
});

test("each source marks only its own games", () => {
  assert.deepEqual(
    cardPriceRefreshScope(adapters, { ...none, tcgplayerCategoryIds: [3] }).gameKeysWithNewPrices,
    ["pokemon"],
  );
  assert.deepEqual(
    cardPriceRefreshScope(adapters, { ...none, cardmarketGameIds: [1] }).gameKeysWithNewPrices,
    ["mtg"],
  );
  assert.deepEqual(
    cardPriceRefreshScope(adapters, { ...none, hasCardKingdomChanges: true }).gameKeysWithNewPrices,
    ["mtg"],
  );
  assert.deepEqual(
    cardPriceRefreshScope(adapters, { ...none, tcgplayerCategoryIds: [86, 1] }).gameKeysWithNewPrices,
    ["mtg", "gundam"],
  );
});
