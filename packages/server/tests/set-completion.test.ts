import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CollectionCopyCounter,
  completionPercent,
  copiesPerCardFor,
  EMPTY_CARD_FILTERS,
  filterSetCards,
  filterSetCompletions,
  formatCompletionPercent,
  resolveScanCard,
  SCAN_RULE_MISSING_FROM_PLAYSET_FIELD,
  SCAN_RULE_MISSING_FROM_SET_FIELD,
  setCardKey,
  setCardStats,
  setCardsApiPath,
  setCompletionApiPath,
  setCompletionListApiPath,
  setCompletionScopeOptions,
  setCompletionScopePicker,
  setCompletionTotals,
  usesCollectionCopyRules,
  withSetCompletionRuleFields,
  type BinConfig,
  type Collection,
  type PlayingCardWithDistance,
  type ScanRoutingContext,
  type SetCompletionCard,
  type SetCompletionSummary,
} from "@magic-vault/shared";
import { setCardFacets, splitSetCardFilters } from "../src/lib/set-card-filters";
import { setCardsPage, setCompletionPage } from "../src/lib/set-completion";

const bins: BinConfig[] = [
  {
    guid: "missing",
    binNumber: 1,
    rules: {
      id: "missing",
      combinator: "and",
      conditions: [{ id: "missing", field: SCAN_RULE_MISSING_FROM_SET_FIELD, operator: "equals", value: "true" }],
    },
  },
  { guid: "rest", binNumber: 2, isCatchAll: true, rules: { id: "rest", combinator: "and", conditions: [] } },
];

function card(id: string, set: string, collectorNumber: string): PlayingCardWithDistance {
  return { id, name: id, set, collectorNumber, distance: 0.1 } as PlayingCardWithDistance;
}

function routedBin(scanned: PlayingCardWithDistance, counter: CollectionCopyCounter | null, configs = bins, gameKey = "mtg") {
  const context: ScanRoutingContext = {
    binSet: null,
    configs,
    fieldDefinitions: withSetCompletionRuleFields([], gameKey),
    binContents: [],
    countCardsInBin: () => 0,
    isBinFull: () => false,
    binRoom: () => Infinity,
    createRuleId: () => "rule",
    collectionCopies: counter ? (copy) => counter.countsWithNewCopy(copy) : undefined,
  };
  return resolveScanCard(
    { scanId: "scan", scannedAt: 0, card: scanned, sessionFoilType: null, fallbackFoilTypes: [] },
    context,
  ).decision.bin?.binNumber;
}

function setCard(collectorNumber: string, copies: number, rarity = "common"): SetCompletionCard {
  return { cardId: collectorNumber, name: `Card ${collectorNumber}`, collectorNumber, rarity, imageSmall: null, marketPrice: null, copies, places: [] };
}

const sets: SetCompletionSummary[] = [
  { code: "aaa", name: "Alpha", cardCount: 10, ownedCount: 0 },
  { code: "bbb", name: "Beta", cardCount: 10, ownedCount: 5 },
  { code: "ccc", name: "Gamma", cardCount: 4, ownedCount: 4 },
];

test("foils and parallels printed with the same number are one card of the set", () => {
  const key = setCardKey({ id: "a", set: "10E", collectorNumber: "042" });
  assert.equal(key, setCardKey({ id: "b", set: "10e", collectorNumber: "42★" }));
  assert.equal(
    setCardKey({ id: "EB01-006", set: "EB01", collectorNumber: "006" }),
    setCardKey({ id: "EB01-006_p1", set: "EB01", collectorNumber: "006" }),
  );
});

test("a reprint that kept another set's number stays its own card", () => {
  assert.notEqual(
    setCardKey({ id: "EB01-006", set: "EB01", collectorNumber: "006" }),
    setCardKey({ id: "ST10-006_p2", set: "EB01", collectorNumber: "006" }),
  );
});

test("cards without a number are told apart by name, and without a set have no key", () => {
  assert.notEqual(
    setCardKey({ id: "a", set: "alp", collectorNumber: null, name: "Apprentice" }),
    setCardKey({ id: "b", set: "alp", collectorNumber: null, name: "Wizard" }),
  );
  assert.equal(setCardKey({ id: "a", set: "", collectorNumber: "1" }), null);
});

test("missing from set matches the first copy only, whatever its finish", () => {
  const counter = new CollectionCopyCounter({ printings: [], names: [], setCards: [["10e|7", 1]] });
  assert.equal(usesCollectionCopyRules(bins), true);
  assert.equal(routedBin(card("owned-foil", "10e", "7★"), counter), 2);
  assert.equal(routedBin(card("new", "10e", "8"), counter), 1);
  counter.track("first", card("new", "10e", "8"));
  assert.equal(routedBin(card("new", "10e", "8"), counter), 2);
});

test("missing from set never matches when the counts are unknown", () => {
  assert.equal(routedBin(card("new", "10e", "8"), null), 2);
  assert.equal(routedBin(card("new", "10e", "8"), new CollectionCopyCounter({ printings: [], names: [] })), 2);
});

test("sets filter by status and search, and sort by completion", () => {
  const all = filterSetCompletions(sets, { search: "", status: "all", sort: "completion" });
  assert.deepEqual(all.map(({ code }) => code), ["ccc", "bbb", "aaa"]);
  assert.deepEqual(
    filterSetCompletions(sets, { search: "bBb", status: "started", sort: "name" }).map(({ code }) => code),
    ["bbb"],
  );
  assert.deepEqual(setCompletionTotals(sets), {
    setCount: 3,
    startedCount: 1,
    completeCount: 1,
    cardCount: 24,
    ownedCardCount: 9,
  });
});

test("set cards filter by ownership and sort by number, and stats count each card once", () => {
  const cards = [setCard("10", 0), setCard("2", 3, "rare"), setCard("1", 1)];
  const query = { search: "", ownership: "all", sort: "number", goal: "single" } as const;
  assert.deepEqual(filterSetCards(cards, query).map(({ cardId }) => cardId), ["1", "2", "10"]);
  assert.deepEqual(filterSetCards(cards, { ...query, ownership: "missing" }).map(({ cardId }) => cardId), ["10"]);
  assert.deepEqual(filterSetCards(cards, query, 1, ["10", "1"]).map(({ cardId }) => cardId), ["1", "10"]);
  assert.deepEqual(filterSetCards(cards, query, 1, []), []);
  const stats = setCardStats(cards);
  assert.equal(stats.ownedCount, 2);
  assert.equal(stats.missingCount, 1);
  assert.equal(stats.extraCopyCount, 2);
  assert.equal(stats.percent, 66.66);
});

test("stats price what is missing and list its most valuable cards first", () => {
  const priced = (number: string, copies: number, rarity: string, marketPrice: number | null) => ({
    ...setCard(number, copies, rarity),
    marketPrice,
  });
  const stats = setCardStats([
    priced("1", 3, "rare", 4),
    priced("2", 0, "rare", 10),
    priced("3", 0, "common", 1),
    priced("4", 0, "common", null),
  ]);
  assert.deepEqual([stats.ownedPrice, stats.missingPrice, stats.totalPrice, stats.unpricedMissingCount], [4, 11, 15, 1]);
  assert.deepEqual(stats.mostValuableMissing.map(({ cardId }) => cardId), ["2", "3"]);
  assert.equal(stats.rarities.find(({ rarity }) => rarity === "rare")?.missingPrice, 10);
  assert.equal(setCardStats([priced("4", 0, "common", null)]).missingPrice, null);
  assert.equal(setCardStats([priced("1", 1, "common", null)]).missingPrice, 0);
});

test("completion shows two decimals and reaches 100 only when the set is complete", () => {
  assert.equal(completionPercent(57, 100), 57);
  assert.equal(formatCompletionPercent(completionPercent(99_999, 100_000), "en"), "99.99");
  assert.equal(formatCompletionPercent(completionPercent(4, 4), "en"), "100.00");
  assert.equal(formatCompletionPercent(completionPercent(1, 3), "de"), "33,33");
});

test("each game offers all its collections first, starting with the preferred collection's game", () => {
  const collections = [
    { guid: "a", game: { key: "mtg" }, sortsByGame: false },
    { guid: "b", game: { key: "pokemon" }, sortsByGame: false },
    { guid: "mixed", game: { key: "mtg" }, sortsByGame: true },
  ] as Collection[];
  assert.deepEqual(setCompletionScopeOptions(collections, null, "b").map(({ value }) => value), ["all:b", "all:a", "a", "b"]);
  assert.equal(setCompletionScopeOptions(collections, "all:a", "b")[0].value, "all:a");
  assert.equal(setCompletionApiPath("all:b"), "/api/collections/b/set-completion?scope=all");
  const request = { search: " bolt ", ownership: "missing", sort: "name", goal: "playset", filters: EMPTY_CARD_FILTERS, page: 2, pageSize: 50 } as const;
  const url = new URL(setCardsApiPath("all:b", "5HY/WE43", request), "http://x");
  assert.equal(url.pathname, "/api/collections/b/set-completion/cards");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    scope: "all", set: "5HY/WE43", search: "bolt", ownership: "missing", sort: "name", goal: "playset", page: "2", limit: "50",
  });
});

test("picking a game narrows the collections to that game", () => {
  const options = setCompletionScopeOptions(
    [
      { guid: "a", game: { key: "pokemon", name: "Pokemon" }, sortsByGame: false },
      { guid: "b", game: { key: "mtg", name: "Magic" }, sortsByGame: false },
      { guid: "c", game: { key: "pokemon", name: "Pokemon" }, sortsByGame: false },
    ] as Collection[],
    "c",
    null,
  );
  const picker = setCompletionScopePicker(options, options.find(({ value }) => value === "c"));
  assert.deepEqual(picker.games.map(({ value }) => value), ["all:b", "all:c"]);
  assert.equal(picker.selectedGame?.value, "all:c");
  assert.deepEqual(picker.scopes.map(({ value }) => value), ["all:c", "a", "c"]);
  assert.equal(setCompletionScopePicker(options, undefined).scopes.length, options.length);
});

test("set filters tell apart what missing cards can match from what only owned copies can", () => {
  const parts = splitSetCardFilters({ ...EMPTY_CARD_FILTERS, rarities: ["rare"], sets: ["aaa"], maxPrice: 1 });
  assert.equal(parts.hasCatalogFilters, true);
  assert.equal(parts.hasPriceFilter, true);
  assert.equal(parts.hasCopyFilters, false);
  assert.equal(splitSetCardFilters({ ...EMPTY_CARD_FILTERS, conditions: ["NM"] }).hasCopyFilters, true);
  assert.equal(splitSetCardFilters({ ...EMPTY_CARD_FILTERS, finish: "foil" }).hasCopyFilters, true);
});

test("set facets count every card of the set, colorless ones included", () => {
  const catalogCard = { name: "", collectorNumber: "", imageSmall: null };
  const facets = setCardFacets(
    {
      code: "aaa",
      name: "Alpha",
      cards: [
        { ...catalogCard, key: "1", cardId: "1", rarity: "rare", colorIdentity: ["W", "U"] },
        { ...catalogCard, key: "2", cardId: "2", rarity: "rare", colorIdentity: [] },
      ],
    },
    { foilTypes: [], conditions: [], languages: [], foilCount: 0, nonFoilCount: 0 },
  );
  assert.deepEqual(facets.rarities, [{ key: "rare", count: 2 }]);
  assert.deepEqual(facets.colors.map(({ key }) => key), ["W", "U", "C"]);
});

test("set cards carry their market price, and none when no price is stored", () => {
  const catalogCard = { name: "", collectorNumber: "", rarity: "", imageSmall: null, colorIdentity: [] };
  const page = setCardsPage(
    {
      code: "aaa",
      name: "Alpha",
      cards: [
        { ...catalogCard, key: "1", cardId: "priced" },
        { ...catalogCard, key: "2", cardId: "unpriced" },
      ],
    },
    new Map([["1", [{ kind: "storage", guid: "box", name: "Box", copies: 2 }]]]),
    { rarities: [], colors: [], foilTypes: [], conditions: [], languages: [], foilCount: 0, nonFoilCount: 0 },
    new Map([["priced", 1.5]]),
    { search: "", ownership: "all", sort: "number", goal: "single" },
    { page: 1, pageSize: 50, selected: null },
    "mtg",
  );
  assert.deepEqual(page.items.map(({ marketPrice, copies }) => [marketPrice, copies]), [[1.5, 2], [null, 0]]);
});

test("the set list is paged, and previews load only for the sets shown", async () => {
  const sets = Array.from({ length: 5 }, (_, index) => ({
    code: `s${index}`,
    name: `Set ${index}`,
    cardCount: 10,
    ownedCount: index === 0 ? 0 : index,
  }));
  const requested: string[][] = [];
  const pageOf = (page: number, status: "all" | "started") =>
    setCompletionPage(sets, { search: "", status, sort: "name", goal: "single" }, { page, pageSize: 2, selected: null }, "mtg", async (codes) => {
      requested.push(codes);
      return new Map([["s3", ["image"]]]);
    });
  const second = await pageOf(2, "all");
  assert.deepEqual(second.items.map(({ code, previewImages }) => [code, previewImages]), [["s2", []], ["s3", ["image"]]]);
  assert.deepEqual([second.total, second.page, second.totals.setCount], [5, 2, 5]);
  const pastTheEnd = await pageOf(9, "started");
  assert.deepEqual([pastTheEnd.page, pastTheEnd.total, pastTheEnd.totals.setCount], [2, 4, 5]);
  assert.deepEqual(requested, [["s2", "s3"], ["s3", "s4"]]);
});

test("the set list request keeps the scope and its filters", () => {
  const url = new URL(setCompletionListApiPath("all:guid", { search: " zen ", status: "started", sort: "name", goal: "single" }, 3), "http://x");
  assert.equal(url.pathname, "/api/collections/guid/set-completion");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    scope: "all", search: "zen", status: "started", sort: "name", page: "3",
  });
});

test("a set's cards are filtered, sorted and paged, while its stats cover the whole set", () => {
  const cards = ["10", "2", "1", "3"].map((number) => ({
    key: number, cardId: number, name: `Card ${number}`, collectorNumber: number, rarity: "common", imageSmall: null, colorIdentity: [],
  }));
  const pageOf = (page: number, ownership: "all" | "missing", matchingCardIds?: string[]) =>
    setCardsPage(
      { code: "aaa", name: "Alpha", cards },
      new Map([["1", [{ kind: "collection", guid: "a", name: "A", copies: 1 }]]]),
      { rarities: [], colors: [], foilTypes: [], conditions: [], languages: [], foilCount: 0, nonFoilCount: 0 },
      new Map(),
      { search: "", ownership, sort: "number", goal: "single" },
      { page, pageSize: 2, selected: null },
      "mtg",
      matchingCardIds,
    );
  const second = pageOf(2, "all");
  assert.deepEqual([second.items.map(({ cardId }) => cardId), second.total, second.page], [["3", "10"], 4, 2]);
  const pastTheEnd = pageOf(9, "missing");
  assert.deepEqual([pastTheEnd.items.map(({ cardId }) => cardId), pastTheEnd.total, pastTheEnd.page], [["10"], 3, 2]);
  const filtered = pageOf(1, "all", ["10"]);
  assert.deepEqual([filtered.total, filtered.stats.cardCount, filtered.stats.ownedCount], [1, 4, 1]);
});

test("a playset counts up to its size per card, and prices every copy still missing", () => {
  const cards = [setCard("1", 6), setCard("2", 1), setCard("3", 0)].map((card) => ({ ...card, marketPrice: 2 }));
  const stats = setCardStats(cards, 4);
  assert.deepEqual([stats.ownedCount, stats.cardCount, stats.missingCount, stats.extraCopyCount], [5, 12, 7, 2]);
  assert.deepEqual([stats.ownedPrice, stats.missingPrice, stats.totalPrice], [10, 14, 24]);
  const query = { search: "", ownership: "missing", sort: "number" } as const;
  assert.deepEqual(filterSetCards(cards, query, 4).map(({ cardId }) => cardId), ["2", "3"]);
  assert.deepEqual([copiesPerCardFor("playset", "yugioh"), copiesPerCardFor("single", "mtg"), copiesPerCardFor("playset", "sorcery")], [3, 1, 1]);
});

test("missing from playset matches until the game's playset is full", () => {
  const playsetBins = bins.map((bin) => ({
    ...bin,
    rules: {
      ...bin.rules,
      conditions: bin.rules.conditions.map((condition) => ({ ...condition, field: SCAN_RULE_MISSING_FROM_PLAYSET_FIELD })),
    },
  })) as BinConfig[];
  const counter = new CollectionCopyCounter({ printings: [], names: [], setCards: [["10e|7", 2]] });
  assert.equal(usesCollectionCopyRules(playsetBins), true);
  assert.equal(routedBin(card("third", "10e", "7"), counter, playsetBins, "yugioh"), 1);
  counter.track("third", card("third", "10e", "7"));
  assert.equal(routedBin(card("fourth", "10e", "7"), counter, playsetBins, "yugioh"), 2);
  assert.equal(routedBin(card("fourth", "10e", "7"), counter, playsetBins, "mtg"), 1);
  assert.equal(withSetCompletionRuleFields([], "sorcery").length, 1);
});
