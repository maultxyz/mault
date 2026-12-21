import "../src/lib/console-timestamps";
import {
  formatCardCatalogBytes,
  parseCardCatalogListArgument,
  selectCardCatalogs,
  type SelectedCardCatalog,
} from "@magic-vault/shared";
import { pool } from "../src/db";
import { cardCatalogIncompatibility } from "../src/lib/card-catalogs/compatibility";
import {
  importCardCatalog,
  importCardCatalogGame,
  loadInstalledCardCatalogs,
} from "../src/lib/card-catalogs/import";
import {
  cardCatalogSourceLocation,
  readCardCatalogManifest,
} from "../src/lib/card-catalogs/source";

const log = (msg: string) => console.log(`[card-catalogs] ${msg}`);

function valueArgument(name: string): string | undefined {
  return (
    process.argv
      .find((arg) => arg.startsWith(`--${name}=`))
      ?.slice(`--${name}=`.length)
      .trim() || undefined
  );
}

const force = process.argv.includes("--force");
const updatesInstalledCatalogs = process.argv.includes("--update");
const listsCatalogsOnly = process.argv.includes("--list");

async function main(): Promise<number> {
  const source = cardCatalogSourceLocation(valueArgument("source"));
  const manifest = await readCardCatalogManifest(source);

  if (listsCatalogsOnly) {
    const installed = await loadInstalledCardCatalogs();
    for (const { game, catalog } of selectCardCatalogs(manifest, {
      gameKeys: null,
      languages: null,
    })) {
      const entry = installed.find(
        (row) => row.gameKey === catalog.gameKey && row.lang === catalog.lang,
      );
      const status = !entry
        ? ""
        : entry.fileSha256 === catalog.file.sha256
          ? " [installed]"
          : " [update available]";
      console.log(
        `${catalog.gameKey}\t${catalog.lang}\t${catalog.cardCount} cards\t${formatCardCatalogBytes(catalog.file.bytes)}\t${game.name}${status}`,
      );
    }
    return 0;
  }

  const incompatibility = cardCatalogIncompatibility(manifest);
  if (incompatibility) {
    log(incompatibility);
    return 1;
  }

  const requestedGameKeys = parseCardCatalogListArgument(valueArgument("games"));
  const requestedLanguages = parseCardCatalogListArgument(valueArgument("languages"));
  if (!updatesInstalledCatalogs && !valueArgument("games")) {
    log("Pass --games=<keys> (or all), or --update to refresh installed catalogs. --list shows what is published.");
    return 1;
  }

  const installed = await loadInstalledCardCatalogs();
  let selected: SelectedCardCatalog[];
  if (updatesInstalledCatalogs) {
    selected = selectCardCatalogs(manifest, { gameKeys: null, languages: null }).filter(
      ({ catalog }) =>
        installed.some(
          (entry) => entry.gameKey === catalog.gameKey && entry.lang === catalog.lang,
        ),
    );
    for (const entry of installed) {
      if (!selected.some(({ catalog }) => catalog.gameKey === entry.gameKey && catalog.lang === entry.lang)) {
        log(`${entry.gameKey} (${entry.lang}) is no longer published; keeping the cards you have.`);
      }
    }
  } else {
    selected = selectCardCatalogs(manifest, {
      gameKeys: requestedGameKeys,
      languages: requestedLanguages,
    });
  }
  if (selected.length === 0) {
    log(updatesInstalledCatalogs ? "No catalogs are installed yet." : "No published catalog matches.");
    return updatesInstalledCatalogs ? 0 : 1;
  }

  const options = { force, log };
  let failures = 0;
  const gameKeys = [...new Set(selected.map(({ game }) => game.gameKey))];
  const importedGameKeys = new Set<string>();
  for (const gameKey of gameKeys) {
    try {
      await importCardCatalogGame(source, manifest, gameKey, options);
      importedGameKeys.add(gameKey);
    } catch (err) {
      failures++;
      log(`${gameKey}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  for (const entry of selected) {
    if (!importedGameKeys.has(entry.game.gameKey)) continue;
    try {
      await importCardCatalog(source, entry, installed, options);
    } catch (err) {
      failures++;
      log(
        `${entry.catalog.gameKey} (${entry.catalog.lang}) failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
  log(failures === 0 ? "Card catalogs are ready." : `${failures} catalog steps failed.`);
  return failures === 0 ? 0 : 1;
}

main()
  .catch((err) => {
    console.error("[card-catalogs] Fatal error:", err);
    return 1;
  })
  .then(async (exitCode) => {
    await pool.end().catch(() => undefined);
    process.exit(exitCode);
  });
