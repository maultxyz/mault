import { confirm, intro, log, multiselect, outro } from "@clack/prompts";
import type { CardCatalogManifest } from "@magic-vault/shared";
import {
  catalogDownloadSize,
  catalogGameHint,
  catalogImportArgs,
  catalogLanguages,
  fetchCatalogManifest,
} from "../lib/catalog-choices";
import { DEFAULT_CATALOG_LANGUAGES } from "../lib/constants/install";
import { runServerScript } from "../lib/docker";
import type { CatalogChoice, CommandOptions } from "../lib/interfaces/install";
import { resolveInstallDirectory } from "../lib/install-state";
import { answered } from "../lib/prompt";

function languageName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

async function chooseGameKeys(manifest: CardCatalogManifest): Promise<string[]> {
  for (;;) {
    const gameKeys = answered(
      await multiselect({
        message: "Which card games do you want? (space picks, enter continues)",
        options: manifest.games.map((game) => ({
          value: game.gameKey,
          label: game.name,
          hint: catalogGameHint(manifest, game.gameKey),
        })),
        required: false,
      }),
    );
    if (gameKeys.length > 0) return gameKeys;
    const continueWithoutGames = answered(
      await confirm({
        message:
          "You didn't pick a card game. Continue without one? Scans can't identify cards until you add a game with `mault catalogs`.",
        initialValue: false,
      }),
    );
    if (continueWithoutGames) return [];
  }
}

export async function chooseCatalogs(
  manifest: CardCatalogManifest,
): Promise<CatalogChoice | null> {
  if (manifest.games.length === 0) {
    log.warn("No card catalogs are published yet. Add a game in Admin later and sync it there.");
    return null;
  }
  const gameKeys = await chooseGameKeys(manifest);
  if (gameKeys.length === 0) return null;
  const available = catalogLanguages(manifest, gameKeys);
  const defaults = DEFAULT_CATALOG_LANGUAGES.filter((lang) => available.includes(lang));
  const languages =
    available.length === 1
      ? available
      : answered(
          await multiselect({
            message: "Which card languages? Scans only match cards in languages you install.",
            options: available.map((lang) => ({
              value: lang,
              label: languageName(lang),
              hint: lang,
            })),
            initialValues: defaults.length > 0 ? defaults : [available[0]],
            required: true,
          }),
        );
  const choice = { gameKeys, languages };
  log.info(`Card data to download: ${catalogDownloadSize(manifest, choice)}.`);
  return choice;
}

export async function importCatalogs(
  directory: string,
  choice: CatalogChoice,
): Promise<void> {
  await runServerScript(directory, "import-card-catalogs", catalogImportArgs(choice));
}

export async function catalogsCommand(options: CommandOptions): Promise<void> {
  const directory = resolveInstallDirectory(options.directory);
  const [subcommand] = options.args;
  if (subcommand === "list") {
    await runServerScript(directory, "import-card-catalogs", ["--list"]);
    return;
  }
  if (subcommand === "update") {
    await runServerScript(directory, "import-card-catalogs", ["--update"]);
    return;
  }
  if (subcommand && subcommand !== "add") {
    throw new Error(`Unknown catalogs command "${subcommand}". Use add, update or list.`);
  }
  intro("Add card catalogs");
  const choice = await chooseCatalogs(await fetchCatalogManifest());
  if (!choice) {
    outro("Nothing to add.");
    return;
  }
  await importCatalogs(directory, choice);
  outro("Card catalogs are ready. Scans match them within a minute or two.");
}
