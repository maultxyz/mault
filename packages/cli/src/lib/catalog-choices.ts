import type { CardCatalogManifest } from "@magic-vault/shared";
import {
  formatCardCatalogBytes,
  parseCardCatalogManifest,
  selectCardCatalogs,
} from "../../../shared/src/card-catalogs";
import {
  CARD_CATALOG_MANIFEST_FILE_NAME,
  CARD_CATALOG_RELEASE_BASE_URL,
} from "../../../shared/src/constants/card-catalogs.constant";
import { DOWNLOAD_TIMEOUT_MS } from "./constants/install";
import type { CatalogChoice } from "./interfaces/install";

export async function fetchCatalogManifest(): Promise<CardCatalogManifest> {
  const url = `${CARD_CATALOG_RELEASE_BASE_URL}/${CARD_CATALOG_MANIFEST_FILE_NAME}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`Downloading the card catalog list failed with HTTP ${response.status}.`);
  }
  return parseCardCatalogManifest(await response.json());
}

export function catalogGameHint(
  manifest: CardCatalogManifest,
  gameKey: string,
): string {
  const catalogs = selectCardCatalogs(manifest, { gameKeys: [gameKey], languages: null });
  const englishCards = catalogs.find(({ catalog }) => catalog.lang === "en")?.catalog.cardCount;
  const languages = catalogs.map(({ catalog }) => catalog.lang).join(", ");
  return englishCards ? `${englishCards} cards in English; ${languages}` : languages;
}

export function catalogLanguages(
  manifest: CardCatalogManifest,
  gameKeys: readonly string[],
): string[] {
  const languages = new Set(
    selectCardCatalogs(manifest, { gameKeys, languages: null }).map(
      ({ catalog }) => catalog.lang,
    ),
  );
  return [...languages].sort((a, b) =>
    a === "en" ? -1 : b === "en" ? 1 : a.localeCompare(b),
  );
}

export function catalogDownloadSize(
  manifest: CardCatalogManifest,
  choice: CatalogChoice,
): string {
  const bytes = selectCardCatalogs(manifest, choice).reduce(
    (total, { catalog }) => total + catalog.file.bytes,
    0,
  );
  return formatCardCatalogBytes(bytes);
}

export function catalogImportArgs(choice: CatalogChoice): string[] {
  return [`--games=${choice.gameKeys.join(",")}`, `--languages=${choice.languages.join(",")}`];
}
