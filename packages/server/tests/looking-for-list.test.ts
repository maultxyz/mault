import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LOOKING_FOR_CARDS_MAX,
  canAddLookingForCard,
  lookingForListSaveSchema,
  toLookingForCardRef,
  withoutRepeatedLookingForCards,
  type LookingForCard,
} from "@magic-vault/shared";

const card = (cardId: string, lang = "en"): LookingForCard => ({
  gameKey: "mtg",
  lang,
  cardId,
  name: `Card ${cardId}`,
  setCode: "tst",
  setName: "Test Set",
  collectorNumber: "1",
  imageUrl: null,
});

test("a looking for list keeps the first copy of a repeated card and its order", () => {
  const cards = [card("b"), card("a"), card("b"), card("a", "de")];
  assert.deepEqual(
    withoutRepeatedLookingForCards(cards).map((entry) => `${entry.cardId}-${entry.lang}`),
    ["b-en", "a-en", "a-de"],
  );
});

test("a card already on the list or past the limit can't be added", () => {
  assert.equal(canAddLookingForCard([card("a")], card("a")), false);
  assert.equal(canAddLookingForCard([card("a")], card("b")), true);
  const fullList = Array.from({ length: LOOKING_FOR_CARDS_MAX }, (_, index) => card(String(index)));
  assert.equal(canAddLookingForCard(fullList, card("new")), false);
});

test("the save request keeps only the card reference and refuses lists over the limit", () => {
  assert.deepEqual(toLookingForCardRef(card("a")), { gameKey: "mtg", lang: "en", cardId: "a" });
  const parsed = lookingForListSaveSchema.safeParse({ cards: [card("a")] });
  assert.deepEqual(parsed.success && parsed.data.cards, [{ gameKey: "mtg", lang: "en", cardId: "a" }]);
  const tooMany = Array.from({ length: LOOKING_FOR_CARDS_MAX + 1 }, (_, index) => card(String(index)));
  assert.equal(lookingForListSaveSchema.safeParse({ cards: tooMany }).success, false);
  assert.equal(lookingForListSaveSchema.safeParse({ cards: [{ gameKey: "mtg" }] }).success, false);
});

test("a trade matches list cards by printing and removing them keeps the rest in order", async () => {
  const { lookingForCardsInTrade, withoutLookingForCards } = await import("@magic-vault/shared");
  const list = [card("a"), card("b"), card("c")];
  const traded = [card("c"), card("a", "de"), card("x")];
  const matched = lookingForCardsInTrade(list, traded);
  assert.deepEqual(matched.map((entry) => entry.cardId), ["c"]);
  assert.deepEqual(withoutLookingForCards(list, matched).map((entry) => entry.cardId), ["a", "b"]);
});
