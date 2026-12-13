import assert from "node:assert/strict";
import { test } from "node:test";
import {
  catalogGamesOf,
  type Collection,
  type Game,
  globalSearchGamesFor,
  isGlobalSearchGameSelected,
  OWNED_CARD_SEARCH_MAX_OFFSET,
  ownedCardSearchGameKey,
  ownedCardSearchOffset,
  selectedGlobalSearchGameKey,
} from "@magic-vault/shared";
import { catalogSearchPageLimit } from "../src/lib/card-search/catalog-search-limit";
import { STORED_SEARCH_LIMIT } from "../src/lib/constants/card-search";

test("owned card search offset defaults to the first page and is capped", () => {
  assert.equal(ownedCardSearchOffset(undefined), 0);
  assert.equal(ownedCardSearchOffset("abc"), 0);
  assert.equal(ownedCardSearchOffset("-8"), 0);
  assert.equal(ownedCardSearchOffset("16"), 16);
  assert.equal(ownedCardSearchOffset("999999"), OWNED_CARD_SEARCH_MAX_OFFSET);
});

test("catalog search page limit keeps the full page by default and never exceeds it", () => {
  assert.equal(catalogSearchPageLimit(undefined), STORED_SEARCH_LIMIT);
  assert.equal(catalogSearchPageLimit("0"), STORED_SEARCH_LIMIT);
  assert.equal(catalogSearchPageLimit("8"), 8);
  assert.equal(catalogSearchPageLimit("5000"), STORED_SEARCH_LIMIT);
});

test("owned card search only accepts well-formed game keys", () => {
  assert.equal(ownedCardSearchGameKey(undefined), null);
  assert.equal(ownedCardSearchGameKey(""), null);
  assert.equal(ownedCardSearchGameKey("mtg"), "mtg");
  assert.equal(ownedCardSearchGameKey("Robert'); drop"), null);
});

test("global search narrows games and collections to the selected game", () => {
  const magic = { gameKey: "mtg", gameName: "Magic", lang: "en", collectionGuid: "a" };
  const pokemon = { gameKey: "pokemon", gameName: "Pokemon", lang: "en", collectionGuid: "b" };
  assert.deepEqual(globalSearchGamesFor([magic, pokemon], null), [magic, pokemon]);
  assert.deepEqual(globalSearchGamesFor([magic, pokemon], "pokemon"), [pokemon]);
  assert.equal(selectedGlobalSearchGameKey([magic, pokemon], "pokemon"), "pokemon");
  assert.equal(selectedGlobalSearchGameKey([magic], "pokemon"), null);
  assert.equal(selectedGlobalSearchGameKey([magic, pokemon], undefined, "pokemon"), "pokemon");
  assert.equal(selectedGlobalSearchGameKey([magic, pokemon], null, "pokemon"), null);
  assert.equal(selectedGlobalSearchGameKey([magic], undefined, "pokemon"), null);
  assert.equal(selectedGlobalSearchGameKey([magic, pokemon], undefined, null), null);
  assert.equal(isGlobalSearchGameSelected(null, undefined), true);
  assert.equal(isGlobalSearchGameSelected("mtg", "pokemon"), false);
});

function testGame(key: string, isActive = true): Game {
  return {
    guid: key,
    key,
    name: key,
    isActive,
    fieldDefinitions: [],
    foilTypes: [],
    apiDocsUrl: null,
    cardThickness: null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  };
}

test("catalog games list every active game, collection games first", () => {
  const collection = { guid: "c1", lang: "de", game: testGame("pokemon") } as Collection;
  const games = [testGame("mtg"), testGame("pokemon"), testGame("pokemonjp"), testGame("retired", false)];
  assert.deepEqual(catalogGamesOf(games, [collection]), [
    { gameKey: "pokemon", gameName: "pokemon", lang: "de", collectionGuid: "c1" },
    { gameKey: "mtg", gameName: "mtg", lang: "en", collectionGuid: null },
    { gameKey: "pokemonjp", gameName: "pokemonjp", lang: "ja", collectionGuid: null },
  ]);
});
