import {
  CARD_CATALOG_ALL_LANGUAGES,
  CARD_CATALOG_FILE_HASH_LENGTH,
  CARD_CATALOG_FORMAT_VERSION,
} from "./constants/card-catalogs.constant";
import type {
  CardCatalogManifest,
  CardCatalogSelection,
  SelectedCardCatalog,
} from "./interfaces/card-catalogs.interface";
import { cardCatalogManifestSchema } from "./schemas/card-catalogs.schema";

export function parseCardCatalogManifest(json: unknown): CardCatalogManifest {
  const manifest = cardCatalogManifestSchema.parse(json);
  if (manifest.formatVersion !== CARD_CATALOG_FORMAT_VERSION) {
    throw new Error(
      `Card catalog format ${manifest.formatVersion} isn't supported (expected ${CARD_CATALOG_FORMAT_VERSION}). Update Mault.`,
    );
  }
  return manifest;
}

export function emptyCardCatalogManifest(
  generatedAt: string,
  embeddingVersion: number,
  printingMarkVersion: number,
): CardCatalogManifest {
  return {
    formatVersion: CARD_CATALOG_FORMAT_VERSION,
    generatedAt,
    embeddingVersion,
    printingMarkVersion,
    games: [],
  };
}

export function parseCardCatalogListArgument(
  value: string | undefined,
): string[] | null {
  const values = (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (values.length === 0 || values.includes(CARD_CATALOG_ALL_LANGUAGES)) {
    return null;
  }
  return values;
}

export function selectCardCatalogs(
  manifest: CardCatalogManifest,
  selection: CardCatalogSelection,
): SelectedCardCatalog[] {
  return manifest.games
    .filter(
      (game) => !selection.gameKeys || selection.gameKeys.includes(game.gameKey),
    )
    .flatMap((game) =>
      game.catalogs
        .filter(
          (catalog) =>
            !selection.languages || selection.languages.includes(catalog.lang),
        )
        .map((catalog) => ({ game, catalog })),
    );
}

export function cardCatalogFileName(
  prefix: string,
  parts: readonly string[],
  sha256: string,
  extension: string,
): string {
  const safeParts = parts.map((part) =>
    part.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
  );
  return `${[prefix, ...safeParts, sha256.slice(0, CARD_CATALOG_FILE_HASH_LENGTH)].join("-")}.${extension}`;
}

export function cardCatalogManifestFileNames(
  manifest: CardCatalogManifest,
): Set<string> {
  return new Set(
    manifest.games.flatMap((game) => [
      game.file.name,
      ...game.catalogs.map((catalog) => catalog.file.name),
    ]),
  );
}

export function formatCardCatalogBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
