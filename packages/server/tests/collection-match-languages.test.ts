import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CARD_SEARCH_ALL_LANGUAGES,
  collectionGameLabel,
  collectionLanguageForMatching,
  collectionMatchLanguages,
  matchLanguageNames,
  matchLanguageOptionValues,
  matchLanguagesSummary,
  normalizeMatchLanguages,
  readsPrintedLanguageEveryScan,
  withMatchLanguageOptionToggled,
  type BinSet,
  type Collection,
} from "@magic-vault/shared";
import { PgDialect } from "drizzle-orm/pg-core";
import { piMatchScopes } from "../src/lib/pi-scan/game-sort";
import { langFilter } from "../src/routes/card/shared";

const english = { lang: "en", matchAllLanguages: false, matchLanguages: [] };
const everyLanguage = { lang: "en", matchAllLanguages: true, matchLanguages: [] };
const englishAndJapanese = { lang: "en", matchAllLanguages: true, matchLanguages: ["en", "ja"] };

test("a language selection only counts while every language matching is on", () => {
  assert.deepEqual(collectionMatchLanguages(english), ["en"]);
  assert.deepEqual(collectionMatchLanguages({ ...english, matchLanguages: ["ja"] }), ["en"]);
  assert.deepEqual(collectionMatchLanguages(englishAndJapanese), ["en", "ja"]);
  assert.equal(collectionMatchLanguages(everyLanguage), null);
  assert.equal(collectionMatchLanguages({ lang: "en", matchAllLanguages: true }), null);
  assert.deepEqual(collectionMatchLanguages({ ...everyLanguage, matchLanguages: ["ja"] }), ["ja"]);
});

test("requested languages are cleaned up", () => {
  assert.deepEqual(normalizeMatchLanguages(["ja", "de", "ja", "klingon", 3]), ["de", "ja"]);
  assert.deepEqual(normalizeMatchLanguages("ja"), []);
  assert.deepEqual(normalizeMatchLanguages(undefined), []);
});

test("scan option toggles match exactly the ticked languages", () => {
  const languagesAfter = (settings: typeof english, option: string) =>
    collectionMatchLanguages({ lang: "en", ...withMatchLanguageOptionToggled(settings, option) });
  assert.deepEqual(languagesAfter(everyLanguage, "ja"), ["ja"]);
  assert.deepEqual(languagesAfter(english, "ja"), ["en", "ja"]);
  assert.deepEqual(languagesAfter(englishAndJapanese, "en"), ["ja"]);
  assert.equal(languagesAfter({ ...everyLanguage, matchLanguages: ["ja"] }, "ja"), null);
  assert.equal(languagesAfter(englishAndJapanese, CARD_SEARCH_ALL_LANGUAGES), null);
  assert.equal(languagesAfter(everyLanguage, CARD_SEARCH_ALL_LANGUAGES), null);
});

test("a single chosen language doesn't need its printed language read on every scan", () => {
  assert.equal(readsPrintedLanguageEveryScan({ ...everyLanguage, matchLanguages: ["ja"] }, "pokemon"), false);
  assert.equal(readsPrintedLanguageEveryScan(englishAndJapanese, "pokemon"), true);
});

test("scan options show the current choice", () => {
  assert.deepEqual(matchLanguageOptionValues(everyLanguage), [CARD_SEARCH_ALL_LANGUAGES]);
  assert.deepEqual(matchLanguageOptionValues(englishAndJapanese), ["en", "ja"]);
  assert.equal(matchLanguagesSummary(english, "Every language"), "English");
  assert.equal(matchLanguagesSummary(englishAndJapanese, "Every language"), "EN, JA");
  assert.equal(matchLanguagesSummary(everyLanguage, "Every language"), "Every language");
});

test("the collection language follows the languages scans look for", () => {
  const languageOf = (matchLanguages: string[], lang = "en", matchAllLanguages = true) =>
    collectionLanguageForMatching({ lang, matchAllLanguages, matchLanguages }, "pokemon", ["de", "en", "ja"]);
  assert.equal(languageOf(["ja"], "en", false), "en");
  assert.equal(languageOf(["en", "ja"], "ja"), "ja");
  assert.equal(languageOf(["ja"]), "ja");
  assert.equal(languageOf(["de", "en"], "ja"), "en");
  assert.equal(languageOf([], ""), "en");
  assert.equal(languageOf([], "de"), "de");
});

test("collection labels show the languages scans look for", () => {
  const game = { key: "pokemon" } as Collection["game"];
  const labelOf = (settings: typeof english) => collectionGameLabel({ game, ...settings }, "Every language");
  assert.match(labelOf(english), / · EN$/);
  assert.match(labelOf(englishAndJapanese), / · EN, JA$/);
  assert.match(labelOf(everyLanguage), / · Every language$/);
  const fiveLanguages = { ...everyLanguage, matchLanguages: ["de", "en", "fr", "ja", "ko"] };
  assert.equal(matchLanguagesSummary(fiveLanguages, "Every language"), "DE, EN, FR +2");
  assert.equal(matchLanguageNames(englishAndJapanese, "Every language"), "English, Japanese");
});

test("printing lookups only read the chosen languages", () => {
  const dialect = new PgDialect();
  const filterOf = (settings: typeof english) =>
    dialect.sqlToQuery(langFilter({ gameKey: "pokemon", ...settings }));
  assert.deepEqual(filterOf(englishAndJapanese).params, ["en", "ja"]);
  assert.deepEqual(filterOf(english).params, ["en"]);
  assert.equal(filterOf(everyLanguage).sql, "");
});

test("the Pi host passes the chosen languages to its searches", () => {
  const [scope] = piMatchScopes({
    sortsByGame: false,
    gameKey: "pokemon",
    ...englishAndJapanese,
    set: { matchGameKeys: [] } as unknown as BinSet,
  });
  assert.deepEqual(scope, { gameKey: "pokemon", ...englishAndJapanese });
});
