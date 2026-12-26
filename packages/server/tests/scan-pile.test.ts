import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardSearchScopeAllowsAllLanguages,
  cardSearchScopeParams,
  correctedScanPileCard,
  defaultScanPileCollectionGuid,
  fileScanPile,
  scanPileCollectionsFor,
  scanPileFilingOutcomeOf,
  scanPileLanguageGroups,
  scanPileSaveRecord,
  prepareScanPileCard,
  scanPileAlternativeKey,
  swappedScanPileCard,
  type Collection,
  type ScanPileCard,
} from "@magic-vault/shared";

function pileCard(scanId: string, lang: string): ScanPileCard {
  return { scanId, lang, gameKey: "mtg", scannedAt: 1, card: { id: scanId, name: scanId } as never };
}

function collection(guid: string, gameKey: string, lang: string, extra: Partial<Collection> = {}): Collection {
  return {
    guid,
    name: guid,
    isActive: false,
    cardCount: 0,
    previewImages: [],
    game: { key: gameKey } as never,
    lang,
    matchAllLanguages: false,
    sortsByGame: false,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...extra,
  };
}

test("language groups split by game and language, biggest first", () => {
  const groups = scanPileLanguageGroups([
    pileCard("a", "ja"),
    pileCard("b", "en"),
    pileCard("c", "en"),
    { ...pileCard("d", "en"), gameKey: "pokemon" },
  ]);
  assert.deepEqual(
    groups.map((group) => [group.gameKey, group.lang, group.cards.length]),
    [["mtg", "en", 2], ["mtg", "ja", 1], ["pokemon", "en", 1]],
  );
});

test("a pile group files into same game collections of its language or every language", () => {
  const collections = [
    collection("english", "mtg", "en"),
    collection("japanese", "mtg", "ja"),
    collection("everyLanguage", "mtg", "en", { matchAllLanguages: true }),
    collection("pokemon", "pokemon", "ja"),
    collection("allGames", "mtg", "ja", { sortsByGame: true }),
  ];
  assert.deepEqual(
    scanPileCollectionsFor(collections, "mtg", "ja").map((candidate) => candidate.guid),
    ["japanese", "everyLanguage"],
  );
  assert.equal(defaultScanPileCollectionGuid(collections, "mtg", "ja", null), "japanese");
  assert.equal(defaultScanPileCollectionGuid(collections, "mtg", "ja", "everyLanguage"), "everyLanguage");
  assert.equal(defaultScanPileCollectionGuid(collections, "mtg", "ja", "english"), "japanese");
  assert.equal(defaultScanPileCollectionGuid(collections, "mtg", "ko", null), "everyLanguage");
  assert.equal(defaultScanPileCollectionGuid(collections, "lorcana", "en", null), null);
});

test("save records drop the pile's game and language", () => {
  const record = scanPileSaveRecord(pileCard("a", "en"));
  assert.equal("gameKey" in record, false);
  assert.equal("lang" in record, false);
  assert.equal(record.scanId, "a");
});

test("filing outcome reads the save answer", () => {
  assert.deepEqual(scanPileFilingOutcomeOf({ success: true }), { kind: "filed" });
  assert.deepEqual(scanPileFilingOutcomeOf({ success: false, scanLimitReached: true }), {
    kind: "stopped",
    reason: "scanLimit",
  });
  assert.deepEqual(scanPileFilingOutcomeOf({ success: false }), { kind: "stopped", reason: "locked" });
});

test("filing stops at the first refused card and keeps the rest", async () => {
  const cards = ["a", "b", "c", "d", "e", "f", "g"].map((scanId) => pileCard(scanId, "en"));
  const filed: string[] = [];
  const result = await fileScanPile({
    cards,
    fileCard: async (card) =>
      card.scanId === "c" ? { kind: "stopped", reason: "scanLimit" } : { kind: "filed" },
    onCardFiled: (card) => filed.push(card.scanId),
  });
  assert.equal(result.stopReason, "scanLimit");
  assert.deepEqual(result.filedScanIds, filed);
  assert.equal(filed.includes("c"), false);
  assert.equal(filed.includes("g"), false);
});

test("filing treats a thrown error as a failed stop", async () => {
  const result = await fileScanPile({
    cards: [pileCard("a", "en")],
    fileCard: async () => {
      throw new Error("offline");
    },
    onCardFiled: () => {},
  });
  assert.deepEqual(result, { filedScanIds: [], stopReason: "failed" });
});

test("filing an empty pile does nothing", async () => {
  assert.deepEqual(
    await fileScanPile({ cards: [], fileCard: async () => ({ kind: "filed" }), onCardFiled: () => {} }),
    { filedScanIds: [], stopReason: null },
  );
});

test("a pile card keeps the scan's condition and session foil without a bin", () => {
  const card = prepareScanPileCard(
    {
      scanId: "scan",
      scannedAt: 5,
      card: { id: "card", name: "Card", lang: "ja", distance: 0.1, confidence: 0.9 } as never,
      sessionFoilType: "foil",
      fallbackFoilTypes: ["foil"],
      condition: "LP",
    },
    { gameKey: "mtg", lang: "all" },
  );
  assert.equal(card.scanId, "scan");
  assert.equal(card.gameKey, "mtg");
  assert.equal(card.lang, "ja");
  assert.equal(card.condition, "LP");
  assert.equal(card.isFoil, true);
  assert.equal("binNumber" in card, false);
});

test("swapping a pile card keeps the old match as an alternative", () => {
  const original = {
    ...pileCard("scan", "en"),
    card: { id: "first", name: "First", lang: "en" } as never,
    lowConfidenceMatch: true,
    alternativeMatches: [{ id: "second", name: "Second", lang: "ja" } as never],
  };
  const swapped = swappedScanPileCard(original, scanPileAlternativeKey({ id: "second", lang: "ja" }));
  assert.equal(swapped?.card?.id, "second");
  assert.equal(swapped?.lang, "ja");
  assert.equal(swapped?.lowConfidenceMatch, undefined);
  assert.deepEqual(swapped?.alternativeMatches?.map((match) => match.id), ["first"]);
  assert.equal(swappedScanPileCard(original, "missing:"), null);
});

test("correcting a pile card to a searched card keeps the old match as an alternative", () => {
  const original = {
    ...pileCard("scan", "en"),
    card: { id: "first", name: "First", lang: "en" } as never,
    lowConfidenceMatch: true,
  };
  const corrected = correctedScanPileCard(original, { id: "searched", name: "Searched", lang: "de" } as never);
  assert.equal(corrected.card?.id, "searched");
  assert.equal(corrected.lang, "de");
  assert.equal(corrected.lowConfidenceMatch, undefined);
  assert.deepEqual(corrected.alternativeMatches?.map((match) => match.id), ["first"]);
  assert.equal(correctedScanPileCard(original, { id: "searched", name: "Searched" } as never).lang, "en");
});

test("a pile group skips collections that don't match its language", () => {
  const collections = [
    collection("englishAndJapanese", "pokemon", "en", { matchAllLanguages: true, matchLanguages: ["ja"] }),
  ];
  assert.equal(scanPileCollectionsFor(collections, "pokemon", "ja").length, 1);
  assert.equal(scanPileCollectionsFor(collections, "pokemon", "it").length, 0);
});

test("a card search is scoped to a collection or to a whole game", () => {
  assert.deepEqual(cardSearchScopeParams({ collectionGuid: "c1" }), { collectionGuid: "c1" });
  assert.deepEqual(cardSearchScopeParams({ gameKey: "mtg" }), { gameKey: "mtg" });
  assert.equal(cardSearchScopeAllowsAllLanguages({ collectionGuid: "c1" }), true);
  assert.equal(cardSearchScopeAllowsAllLanguages({ gameKey: "mtg" }), false);
});
