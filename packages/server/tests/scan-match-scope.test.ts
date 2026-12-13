import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultCatalogLangOf } from "@magic-vault/shared";
import { gameOnlyScanMatchScope } from "../src/lib/card-search/scan-match-scope";

test("game-only scan scope needs a known game", async () => {
  assert.equal(await gameOnlyScanMatchScope(undefined, undefined), null);
  assert.equal(await gameOnlyScanMatchScope("not-a-game", "en"), null);
});

test("game-only scan scope defaults to the game's catalog language", async () => {
  assert.deepEqual(await gameOnlyScanMatchScope("mtg", undefined), {
    gameKey: "mtg",
    lang: defaultCatalogLangOf("mtg"),
    matchAllLanguages: false,
  });
});

test("game-only scan scope matches every language when asked", async () => {
  assert.deepEqual(await gameOnlyScanMatchScope("mtg", "all"), {
    gameKey: "mtg",
    lang: defaultCatalogLangOf("mtg"),
    matchAllLanguages: true,
  });
});
