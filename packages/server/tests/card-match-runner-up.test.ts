import assert from "node:assert/strict";
import { test } from "node:test";
import { closestGameResult } from "../src/lib/card-search/match-scopes";
import { sameCardAsLeaderFlags } from "../src/lib/card-search/same-card-group";
import type {
  CardMatchSearchResult,
  CollectionMatchScope,
} from "../src/lib/interfaces/card-search";

function printing(
  lang: string,
  name: string,
  setCode: string,
  collectorNumber: string | null,
) {
  return { lang, name, setCode, collectorNumber };
}

test("the same printing in another language counts as the leader's card, and so do its other printings", () => {
  assert.deepEqual(
    sameCardAsLeaderFlags([
      printing("fr", "Éclair", "m10", "146"),
      printing("en", "Lightning Bolt", "M10", "146"),
      printing("en", "Lightning Bolt", "2xm", "129"),
      printing("en", "Shock", "m19", "156"),
    ]),
    [true, true, true, false],
  );
});

test("a printing joined late still pulls in earlier rows of its name", () => {
  assert.deepEqual(
    sameCardAsLeaderFlags([
      printing("de", "Blitzschlag", "m10", "146"),
      printing("en", "Lightning Bolt", "2xm", "129"),
      printing("en", "Lightning Bolt", "m10", "146"),
    ]),
    [true, true, true],
  );
});

test("in one language a shared set and number never joins a different name", () => {
  assert.deepEqual(
    sameCardAsLeaderFlags([
      printing("en", "Plains", "hob", "1"),
      printing("en", "Island", "hob", "1"),
      printing("en", "Plains", "m21", "260"),
    ]),
    [true, false, true],
  );
});

function scopeFor(gameKey: string): CollectionMatchScope {
  return { gameKey, lang: "en", matchAllLanguages: false };
}

function result(
  nearestDistance: number | null,
  matchedDistance: number | null,
): CardMatchSearchResult {
  return {
    message: "",
    success: true,
    nearestDistance,
    data:
      matchedDistance === null
        ? null
        : [{ id: "card", cardId: "card", lang: "en", distance: matchedDistance, confidence: 1 }],
  };
}

test("an ambiguous match in the collection's game beats a farther match in another game", () => {
  const picked = closestGameResult([
    { scope: scopeFor("mtg"), result: result(0.05, null) },
    { scope: scopeFor("pokemon"), result: result(0.3, 0.3) },
  ]);
  assert.equal(picked.scope.gameKey, "mtg");
});

test("another game wins when its nearest face is closer", () => {
  const picked = closestGameResult([
    { scope: scopeFor("mtg"), result: result(0.45, null) },
    { scope: scopeFor("pokemon"), result: result(0.2, 0.2) },
  ]);
  assert.equal(picked.scope.gameKey, "pokemon");
});

test("games compare their nearest face, not a promoted leader", () => {
  const picked = closestGameResult([
    { scope: scopeFor("mtg"), result: result(0.1, 0.18) },
    { scope: scopeFor("pokemon"), result: result(0.15, 0.15) },
  ]);
  assert.equal(picked.scope.gameKey, "mtg");
});

test("a game whose index is not loaded never wins", () => {
  const picked = closestGameResult([
    { scope: scopeFor("mtg"), result: result(0.39, 0.39) },
    { scope: scopeFor("pokemon"), result: result(null, null) },
  ]);
  assert.equal(picked.scope.gameKey, "mtg");
});
