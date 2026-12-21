import "../src/lib/console-timestamps";
import {
  CARD_CATALOG_MANIFEST_FILE_NAME,
  PRINTING_MARK_VERSION,
  emptyCardCatalogManifest,
  parseCardCatalogListArgument,
  parseCardCatalogManifest,
  type CardCatalogGameEntry,
  type CardCatalogManifest,
} from "@magic-vault/shared";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "../src/db";
import {
  cardCatalogSourceFingerprint,
  exportCardCatalog,
  exportCardCatalogGame,
} from "../src/lib/card-catalogs/export";
import { CARD_EMBEDDING_VERSION } from "../src/lib/constants/sync";
import { SYNC_SOURCES } from "../src/lib/sync-job/sources";

const log = (msg: string) => console.log(`[export-card-catalogs] ${msg}`);

function valueArgument(name: string): string | undefined {
  return (
    process.argv
      .find((arg) => arg.startsWith(`--${name}=`))
      ?.slice(`--${name}=`.length)
      .trim() || undefined
  );
}

async function readPreviousManifest(
  manifestPath: string | undefined,
  generatedAt: string,
): Promise<CardCatalogManifest> {
  const empty = emptyCardCatalogManifest(
    generatedAt,
    CARD_EMBEDDING_VERSION,
    PRINTING_MARK_VERSION,
  );
  if (!manifestPath || !existsSync(manifestPath)) return empty;
  const previous = parseCardCatalogManifest(
    JSON.parse(await readFile(manifestPath, "utf8")),
  );
  if (
    previous.embeddingVersion !== CARD_EMBEDDING_VERSION ||
    previous.printingMarkVersion !== PRINTING_MARK_VERSION
  ) {
    log("The published catalogs were made with older versions; exporting everything again.");
    return empty;
  }
  return previous;
}

async function main(): Promise<number> {
  const outputDirectory = valueArgument("out");
  if (!outputDirectory) {
    log("Pass --out=<directory>.");
    return 1;
  }
  await mkdir(outputDirectory, { recursive: true });
  const requestedGameKeys = parseCardCatalogListArgument(valueArgument("games"));
  const requestedLanguages = parseCardCatalogListArgument(valueArgument("languages"));
  const generatedAt = new Date().toISOString();
  const previous = await readPreviousManifest(
    valueArgument("previous-manifest"),
    generatedAt,
  );

  const games: CardCatalogGameEntry[] = [];
  let exportedFiles = 0;
  for (const source of Object.values(SYNC_SOURCES)) {
    const previousGame = previous.games.find((game) => game.gameKey === source.gameKey);
    if (requestedGameKeys && !requestedGameKeys.includes(source.gameKey)) {
      if (previousGame) games.push(previousGame);
      continue;
    }
    const exportedGame = await exportCardCatalogGame(source.gameKey, outputDirectory);
    if (!exportedGame) {
      log(`${source.gameKey}: no game row, skipped.`);
      continue;
    }
    const catalogs = [];
    for (const lang of source.languages) {
      const previousCatalog = previousGame?.catalogs.find((catalog) => catalog.lang === lang);
      if (requestedLanguages && !requestedLanguages.includes(lang)) {
        if (previousCatalog) catalogs.push(previousCatalog);
        continue;
      }
      const fingerprint = await cardCatalogSourceFingerprint(source.gameKey, lang);
      if (fingerprint.cardCount === 0) continue;
      if (previousCatalog?.sourceFingerprint === fingerprint.fingerprint) {
        log(`${source.gameKey} (${lang}): unchanged.`);
        catalogs.push(previousCatalog);
        continue;
      }
      log(`${source.gameKey} (${lang}): exporting ${fingerprint.cardCount} cards...`);
      const entry = await exportCardCatalog(
        source.gameKey,
        lang,
        outputDirectory,
        fingerprint,
        generatedAt,
      );
      log(`${source.gameKey} (${lang}): wrote ${entry.file.name} (${entry.file.bytes} bytes).`);
      catalogs.push(entry);
      exportedFiles++;
    }
    if (catalogs.length === 0) continue;
    const { file } = exportedGame;
    games.push({
      gameKey: source.gameKey,
      name: exportedGame.name,
      file: { name: file.name, bytes: file.bytes, sha256: file.sha256 },
      catalogs,
    });
  }

  const manifest: CardCatalogManifest = {
    ...emptyCardCatalogManifest(generatedAt, CARD_EMBEDDING_VERSION, PRINTING_MARK_VERSION),
    games,
  };
  await writeFile(
    path.join(outputDirectory, CARD_CATALOG_MANIFEST_FILE_NAME),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  log(`Exported ${exportedFiles} changed catalogs; wrote ${CARD_CATALOG_MANIFEST_FILE_NAME}.`);
  return 0;
}

main()
  .catch((err) => {
    console.error("[export-card-catalogs] Fatal error:", err);
    return 1;
  })
  .then(async (exitCode) => {
    await pool.end().catch(() => undefined);
    process.exit(exitCode);
  });
