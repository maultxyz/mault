import assert from "node:assert/strict";
import { test } from "node:test";
import {
  IN_PERSON_TRADE_RECEIVED_CARDS_MAX,
  TRADE_OFFER_CARD_QUANTITY_MAX,
  addScannedReceivedTradeCard,
  chooseInPersonTradeGivenCopy,
  defaultReceiveCollection,
  inPersonTradeGivenCopiesRequestSchema,
  inPersonTradeGivenCopySubtitle,
  inPersonTradeQuoteRequestSchema,
  removeScannedReceivedTradeCard,
  type InPersonTradeGivenCopy,
} from "@magic-vault/shared";

const givenCopy = (overrides: Partial<InPersonTradeGivenCopy> = {}): InPersonTradeGivenCopy => ({
  scanId: "scan",
  collectionGuid: "collection",
  collectionName: "Binder",
  cardName: "Sol Ring",
  setCode: "cmm",
  setName: "Commander Masters",
  collectorNumber: "1",
  imageUrl: null,
  isFoil: false,
  locationGuid: null,
  locationName: null,
  locationPosition: null,
  condition: "NM",
  foilType: null,
  stamp: null,
  language: null,
  isSamePrinting: true,
  copyCount: 1,
  ...overrides,
});

const receivedCard = (cardId: string, quantity = 1) => ({ cardId, quantity });
const isSameCard = (card: { cardId: string }, scanned: { cardId: string }) => card.cardId === scanned.cardId;

test("a scanned card with one kind of owned copy is given straight away", () => {
  const copy = givenCopy({ copyCount: 4 });
  assert.deepEqual(chooseInPersonTradeGivenCopy([copy]), { kind: "add", copy });
});

test("copies that differ are left for the owner to choose", () => {
  const copies = [givenCopy(), givenCopy({ scanId: "foil", isFoil: true })];
  assert.deepEqual(chooseInPersonTradeGivenCopy(copies), { kind: "choose", copies });
});

test("another printing is never given without asking", () => {
  const copies = [givenCopy({ isSamePrinting: false })];
  assert.deepEqual(chooseInPersonTradeGivenCopy(copies), { kind: "choose", copies });
  assert.deepEqual(chooseInPersonTradeGivenCopy([]), { kind: "not-owned" });
});

test("copy subtitles name what tells copies apart", () => {
  assert.equal(
    inPersonTradeGivenCopySubtitle(givenCopy({ isFoil: true, condition: "LP", locationName: "Box 1" }), "Foil"),
    "Commander Masters · #1 · Foil · Box 1 · LP",
  );
});

test("scanning the same received card again raises its quantity", () => {
  const once = addScannedReceivedTradeCard([], receivedCard("a"), isSameCard);
  const twice = addScannedReceivedTradeCard(once.cards, receivedCard("a"), isSameCard);
  assert.deepEqual(twice, { cards: [receivedCard("a", 2)], isAdded: true });
  const undone = removeScannedReceivedTradeCard(twice.cards, receivedCard("a"), isSameCard);
  assert.deepEqual(undone, [receivedCard("a")]);
  assert.deepEqual(removeScannedReceivedTradeCard(undone, receivedCard("a"), isSameCard), []);
});

test("a full stack starts a new line and undo removes that line", () => {
  const full = [receivedCard("a", TRADE_OFFER_CARD_QUANTITY_MAX)];
  const added = addScannedReceivedTradeCard(full, receivedCard("a"), isSameCard);
  assert.deepEqual(added.cards, [...full, receivedCard("a")]);
  assert.deepEqual(removeScannedReceivedTradeCard(added.cards, receivedCard("a"), isSameCard), full);
});

test("received cards stop at the trade limit", () => {
  const cards = Array.from({ length: IN_PERSON_TRADE_RECEIVED_CARDS_MAX }, (_, index) => receivedCard(String(index)));
  assert.deepEqual(addScannedReceivedTradeCard(cards, receivedCard("new"), isSameCard), { cards, isAdded: false });
});

test("received cards default to a collection that has a game", () => {
  const allGames = { guid: "all", game: null };
  const magic = { guid: "magic", game: { key: "mtg" } };
  assert.equal(defaultReceiveCollection([allGames, magic], allGames), magic);
  assert.equal(defaultReceiveCollection([allGames], null), null);
});

test("requests from older apps without a catalog language stay valid", () => {
  const received = [{ cardId: "a", quantity: 1, condition: "NM", isFoil: false }];
  assert.deepEqual(inPersonTradeQuoteRequestSchema.parse({ givenScanIds: [], received }).received, received);
  assert.equal(
    inPersonTradeQuoteRequestSchema.parse({ givenScanIds: [], received: [{ ...received[0], lang: "ja" }] }).received[0]
      .lang,
    "ja",
  );
  assert.equal(
    inPersonTradeGivenCopiesRequestSchema.safeParse({
      gameKey: "mtg",
      cardId: "a",
      cardName: "Sol Ring",
      excludedScanIds: ["not-a-guid"],
    }).success,
    false,
  );
});
