import assert from "node:assert/strict";
import { test } from "node:test";
import { orderReviewSwipeCards, reviewSwipeCardKey, type ReviewGridCard } from "@magic-vault/shared";

const cards = ["a", "b", "c"].map((scanId) => ({ scanId }) as ReviewGridCard);
const orderedScanIds = (sentToBack: string[]) => orderReviewSwipeCards(cards, sentToBack).map((card) => card.scanId);

test("cards keep their order until one is sent to the back", () => {
  assert.deepEqual(orderedScanIds([]), ["a", "b", "c"]);
  assert.deepEqual(orderedScanIds(["a"]), ["b", "c", "a"]);
});

test("the card sent back last comes last, also the second time", () => {
  assert.deepEqual(orderedScanIds(["a", "b"]), ["c", "a", "b"]);
  assert.deepEqual(orderedScanIds(["a", "b", "c", "a"]), ["b", "c", "a"]);
});

test("a card gets a new key each time it is sent to the back", () => {
  assert.equal(reviewSwipeCardKey(cards[0], []), "a:0");
  assert.equal(reviewSwipeCardKey(cards[0], ["a", "b", "a"]), "a:2");
});
