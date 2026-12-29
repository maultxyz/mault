import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import {
  CARD_CATALOG_FORMAT_VERSION,
  PRINTING_MARK_VERSION,
  cardCatalogFileName,
  cardCatalogManifestFileNames,
  parseCardCatalogListArgument,
  parseCardCatalogManifest,
  selectCardCatalogs,
  type CardCatalogManifest,
} from "@magic-vault/shared";
import { cardCatalogIncompatibility } from "../src/lib/card-catalogs/compatibility";
import {
  cardCatalogSourceLocation,
  fetchCardCatalogFile,
  readCardCatalogLines,
} from "../src/lib/card-catalogs/source";
import { CARD_EMBEDDING_VERSION } from "../src/lib/constants/sync";
import { dailyJobsHour, millisecondsUntilNextDailyRun } from "../src/lib/daily-jobs";

const SHA = "a".repeat(64);

function catalogFile(name: string) {
  return { name, bytes: 10, sha256: SHA };
}

const manifest: CardCatalogManifest = {
  formatVersion: CARD_CATALOG_FORMAT_VERSION,
  generatedAt: "2026-12-20T00:00:00.000Z",
  embeddingVersion: CARD_EMBEDDING_VERSION,
  printingMarkVersion: PRINTING_MARK_VERSION,
  games: [
    {
      gameKey: "mtg",
      name: "Magic: The Gathering",
      file: catalogFile("game-mtg-aaaaaaaaaaaa.json.gz"),
      catalogs: ["en", "de"].map((lang) => ({
        gameKey: "mtg",
        lang,
        cardCount: 5,
        sourceFingerprint: "f",
        exportedAt: "2026-12-20T00:00:00.000Z",
        file: catalogFile(`cards-mtg-${lang}-aaaaaaaaaaaa.ndjson.gz`),
      })),
    },
    {
      gameKey: "pokemon",
      name: "Pokémon",
      file: catalogFile("game-pokemon-aaaaaaaaaaaa.json.gz"),
      catalogs: [
        {
          gameKey: "pokemon",
          lang: "en",
          cardCount: 3,
          sourceFingerprint: "f",
          exportedAt: "2026-12-20T00:00:00.000Z",
          file: catalogFile("cards-pokemon-en-aaaaaaaaaaaa.ndjson.gz"),
        },
      ],
    },
  ],
};

test("parses a published manifest and refuses other format versions", () => {
  assert.deepEqual(parseCardCatalogManifest(JSON.parse(JSON.stringify(manifest))), manifest);
  assert.throws(
    () => parseCardCatalogManifest({ ...manifest, formatVersion: CARD_CATALOG_FORMAT_VERSION + 1 }),
    /isn't supported/,
  );
  assert.throws(() =>
    parseCardCatalogManifest({
      ...manifest,
      games: [{ ...manifest.games[0], file: catalogFile("../escape.gz") }],
    }),
  );
});

test("selects catalogs by game and language", () => {
  const labels = (gameKeys: string[] | null, languages: string[] | null) =>
    selectCardCatalogs(manifest, { gameKeys, languages }).map(
      ({ catalog }) => `${catalog.gameKey}:${catalog.lang}`,
    );
  assert.deepEqual(labels(null, null), ["mtg:en", "mtg:de", "pokemon:en"]);
  assert.deepEqual(labels(["mtg"], null), ["mtg:en", "mtg:de"]);
  assert.deepEqual(labels(null, ["en"]), ["mtg:en", "pokemon:en"]);
  assert.deepEqual(labels(["pokemon"], ["de"]), []);
});

test("list arguments treat blank and all as everything", () => {
  assert.equal(parseCardCatalogListArgument(undefined), null);
  assert.equal(parseCardCatalogListArgument(" "), null);
  assert.equal(parseCardCatalogListArgument("mtg,all"), null);
  assert.deepEqual(parseCardCatalogListArgument("mtg, pokemon"), ["mtg", "pokemon"]);
});

test("file names carry the content hash and stay URL safe", () => {
  assert.equal(
    cardCatalogFileName("cards", ["one-piece", "zh-Hant"], "0123456789abcdef", "ndjson.gz"),
    "cards-one_piece-zh_hant-0123456789ab.ndjson.gz",
  );
  assert.deepEqual(
    [...cardCatalogManifestFileNames(manifest)].sort(),
    [
      "cards-mtg-de-aaaaaaaaaaaa.ndjson.gz",
      "cards-mtg-en-aaaaaaaaaaaa.ndjson.gz",
      "cards-pokemon-en-aaaaaaaaaaaa.ndjson.gz",
      "game-mtg-aaaaaaaaaaaa.json.gz",
      "game-pokemon-aaaaaaaaaaaa.json.gz",
    ],
  );
});

test("refuses catalogs made with other embedding or printing mark versions", () => {
  assert.equal(cardCatalogIncompatibility(manifest), null);
  assert.match(
    cardCatalogIncompatibility({ ...manifest, embeddingVersion: CARD_EMBEDDING_VERSION + 1 }) ?? "",
    /embedding version/,
  );
  assert.match(
    cardCatalogIncompatibility({ ...manifest, printingMarkVersion: PRINTING_MARK_VERSION + 1 }) ?? "",
    /printing mark version/,
  );
});

test("source location trims trailing slashes and defaults to the release", () => {
  assert.equal(cardCatalogSourceLocation("https://example.com/catalogs/"), "https://example.com/catalogs");
  assert.match(cardCatalogSourceLocation(undefined), /releases\/download\/card-catalogs$/);
});

test("reads a local catalog file only when its hash matches", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "catalog-test-"));
  try {
    const lines = [{ cardId: "a" }, { cardId: "b", name: "Ü" }];
    const content = gzipSync(lines.map((line) => JSON.stringify(line)).join("\n") + "\n");
    await writeFile(path.join(directory, "cards.ndjson.gz"), content);
    const sha256 = createHash("sha256").update(content).digest("hex");
    const filePath = await fetchCardCatalogFile(
      directory,
      { name: "cards.ndjson.gz", bytes: content.length, sha256 },
      directory,
    );
    const read = [];
    for await (const line of readCardCatalogLines(filePath)) read.push(line);
    assert.deepEqual(read, lines);
    await assert.rejects(
      fetchCardCatalogFile(directory, { name: "cards.ndjson.gz", bytes: 1, sha256: SHA }, directory),
      /damaged/,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("card text with Unicode line separators stays one line", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "catalog-test-"));
  try {
    const filePath = path.join(directory, "cards.ndjson.gz");
    const cards = [{ cardId: "a", text: "飛行\u2028警戒\u2029速攻" }, { cardId: "b", text: "" }];
    await writeFile(filePath, gzipSync(cards.map((card) => JSON.stringify(card)).join("\n")));
    const read: unknown[] = [];
    for await (const card of readCardCatalogLines(filePath)) read.push(card);
    assert.deepEqual(read, cards);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("daily jobs run at the next configured hour", () => {
  const now = new Date(2026, 11, 20, 3, 30, 0);
  assert.equal(millisecondsUntilNextDailyRun(now, 4), 30 * 60_000);
  assert.equal(millisecondsUntilNextDailyRun(new Date(2026, 11, 20, 4, 0, 0), 4), 24 * 3_600_000);
  assert.equal(dailyJobsHour(undefined), 4);
  assert.equal(dailyJobsHour("23"), 23);
  assert.throws(() => dailyJobsHour("24"));
});
