import assert from "node:assert/strict";
import { test } from "node:test";
import type { BinSet } from "@magic-vault/shared";
import {
  activeScanPreset,
  piGameOnlyMatchRequest,
  piMatchScopes,
  sortsOnlyByGame,
} from "../src/lib/pi-scan/game-sort";

const preset = (overrides: Partial<BinSet>): BinSet =>
  ({
    guid: "preset",
    isActive: true,
    skipSaving: false,
    matchGameKeys: [],
    game: null,
    bins: [],
    ...overrides,
  }) as BinSet;

const embeddings = { embedding: [0.1, 0.2] };

test("an all-games collection uses its active preset without a game and always sorts only", () => {
  const mtgPreset = preset({ guid: "mtg", game: { guid: "g", key: "mtg", name: "Magic" } });
  const gameSortPreset = preset({ guid: "games", matchGameKeys: ["mtg", "pokemon"] });
  const active = activeScanPreset([mtgPreset, gameSortPreset], { sortsByGame: true, gameKey: null });
  assert.equal(active?.guid, "games");
  assert.equal(active?.skipSaving, true);
  assert.equal(
    activeScanPreset([mtgPreset, gameSortPreset], { sortsByGame: false, gameKey: "mtg" })?.guid,
    "mtg",
  );
});

test("game sort scopes come only from the games assigned to bins", () => {
  const context = {
    sortsByGame: true,
    gameKey: null,
    lang: "en",
    matchAllLanguages: false,
    set: preset({ matchGameKeys: ["mtg", "pokemon"] }),
  };
  assert.equal(sortsOnlyByGame(context), true);
  assert.deepEqual(
    piMatchScopes(context).map((scope) => scope.gameKey),
    ["mtg", "pokemon"],
  );
});

test("game sort match requests ask the server for the game only, with no printing or language hints", () => {
  const request = piGameOnlyMatchRequest(
    {
      sortsByGame: true,
      gameKey: null,
      lang: "en",
      matchAllLanguages: false,
      set: preset({ matchGameKeys: ["lorcana"] }),
    },
    embeddings,
  );
  assert.equal(request?.gameOnly, true);
  assert.equal(request?.primaryGameKey, "lorcana");
  assert.equal(request?.printingMarkGrids, null);
  assert.equal(request?.printedLanguageCode, null);
  assert.deepEqual(request?.preferredSetCodes, []);
});

test("game sort without assigned games skips the server so every card goes to the catch-all", () => {
  assert.equal(
    piGameOnlyMatchRequest(
      { sortsByGame: true, gameKey: null, lang: "en", matchAllLanguages: false, set: preset({}) },
      embeddings,
    ),
    null,
  );
});

test("single game collections keep their own scope first", () => {
  const scopes = piMatchScopes({
    sortsByGame: false,
    gameKey: "mtg",
    lang: "de",
    matchAllLanguages: true,
    set: preset({ matchGameKeys: ["pokemon"] }),
  });
  assert.deepEqual(scopes[0], { gameKey: "mtg", lang: "de", matchAllLanguages: true });
  assert.equal(scopes[1]?.gameKey, "pokemon");
});
