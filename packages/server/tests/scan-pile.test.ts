import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardSearchScopeAllowsAllLanguages,
  cardSearchScopeParams,
  correctedScanPileCard,
  defaultScanPileCollectionGuid,
  fileScanPile,
  fileScanPileGroups,
  readyScanPileCardCount,
  scanPileLanguageForGame,
  sessionFoilTypeForGame,
  summarizeScanPileGroups,
  scanPileCollectionsFor,
  scanPileGroupsForCollection,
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

test("a pile summary tells several games apart from several languages", () => {
  const magicEnglish = { gameKey: "mtg", lang: "en" };
  const magicJapanese = { gameKey: "mtg", lang: "ja" };
  const pokemonEnglish = { gameKey: "pokemon", lang: "en" };
  assert.equal(summarizeScanPileGroups([magicEnglish]).mix, null);
  assert.equal(summarizeScanPileGroups([magicEnglish, magicJapanese]).mix, "severalLanguages");
  assert.equal(summarizeScanPileGroups([magicEnglish, pokemonEnglish]).mix, "severalGames");
  assert.deepEqual(summarizeScanPileGroups([magicEnglish, magicJapanese, pokemonEnglish]), {
    mix: "severalGamesAndLanguages",
    gameCount: 2,
    languageCount: 2,
  });
});

test("filing a mixed pile files the ready groups and keeps the ones without a collection", async () => {
  const groups = [
    { gameKey: "mtg", lang: "en", collectionGuid: null, cards: [pileCard("a", "en")] },
    { gameKey: "pokemon", lang: "ja", collectionGuid: "pokemon", cards: [pileCard("b", "ja"), pileCard("c", "ja")] },
  ];
  assert.equal(readyScanPileCardCount(groups), 2);
  const filedInto: string[] = [];
  const result = await fileScanPileGroups({
    groups,
    fileCard: async (card, collectionGuid) => {
      filedInto.push(`${card.scanId}:${collectionGuid}`);
      return { kind: "filed" };
    },
    onCardFiled: () => {},
  });
  assert.deepEqual(filedInto, ["b:pokemon", "c:pokemon"]);
  assert.deepEqual(result, { filedScanIds: ["b", "c"], stopReason: "collectionUnavailable" });
});

test("a locked collection doesn't hold back the pile's other collections, a scan limit does", async () => {
  const groups = [
    { gameKey: "mtg", lang: "en", collectionGuid: "first", cards: [pileCard("a", "en")] },
    { gameKey: "mtg", lang: "ja", collectionGuid: "first", cards: [pileCard("b", "ja")] },
    { gameKey: "pokemon", lang: "en", collectionGuid: "second", cards: [pileCard("c", "en")] },
  ];
  const fileWith = async (reason: "locked" | "scanLimit") => {
    const tried: string[] = [];
    const result = await fileScanPileGroups({
      groups,
      fileCard: async (card, collectionGuid) => {
        tried.push(card.scanId);
        return collectionGuid === "first" ? { kind: "stopped", reason } : { kind: "filed" };
      },
      onCardFiled: () => {},
    });
    return { tried, ...result };
  };
  assert.deepEqual(await fileWith("locked"), { tried: ["a", "c"], filedScanIds: ["c"], stopReason: "locked" });
  assert.deepEqual(await fileWith("scanLimit"), { tried: ["a"], filedScanIds: [], stopReason: "scanLimit" });
});

test("switching the pile's game drops a finish it doesn't have and brings back its language", () => {
  assert.equal(sessionFoilTypeForGame("Cold Foil", ["Foil", "Etched"]), null);
  assert.equal(sessionFoilTypeForGame("Foil", ["Foil", "Etched"]), "Foil");
  assert.equal(sessionFoilTypeForGame("Foil", []), null);
  assert.equal(scanPileLanguageForGame("pokemon", { pokemon: "ja" }), "ja");
  assert.equal(scanPileLanguageForGame("mtg", { pokemon: "ja" }), "en");
});

test("correcting a pile card to another game moves it and drops the old game's details", () => {
  const original = {
    ...pileCard("scan", "ja"),
    isFoil: true,
    foilType: "Etched",
    stamp: "promo",
    alternativeMatches: [{ id: "other", name: "Other" } as never],
  };
  const corrected = {
    ...original,
    ...correctedScanPileCard(original, { id: "pikachu", name: "Pikachu", lang: "en" } as never, "pokemon"),
  };
  assert.equal(corrected.gameKey, "pokemon");
  assert.equal(corrected.lang, "en");
  assert.equal(corrected.foilType, undefined);
  assert.equal(corrected.isFoil, undefined);
  assert.equal(corrected.stamp, undefined);
  assert.equal(corrected.alternativeMatches, undefined);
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

test("an intake uses only the pile cards its collection can hold", () => {
  const cards = [pileCard("a", "en"), pileCard("b", "ja"), pileCard("c", "en")];
  const groups = scanPileGroupsForCollection(cards, collection("intake", "mtg", "en"));
  assert.deepEqual(
    groups.map((group) => [group.lang, group.cards.length, group.collectionGuid]),
    [["en", 2, "intake"], ["ja", 1, null]],
  );
});
