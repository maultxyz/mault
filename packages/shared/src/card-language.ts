import {
  CARD_LANGUAGE_BY_TEXT,
  CARD_LANGUAGES,
  CARD_SEARCH_ALL_LANGUAGES,
  DEFAULT_CARD_LANGUAGE,
  LANGUAGE_LABELS,
  MATCH_LANGUAGES_SUMMARY_MAX_CODES,
} from "./constants/card-language.constant";
import { defaultCatalogLangOf } from "./global-search";
import type { Collection, CollectionMatchLanguageSettings } from "./interfaces/collections.interface";
import type { EditCollectionFormValues } from "./interfaces/form-schemas.interface";
import {
  OCR_REGIONS_BY_GAME_KEY,
  PRINTED_LANGUAGE_CODES_BY_GAME_KEY,
} from "./constants/ocr-regions.constant";
import type {
  CardLanguage,
  CardLanguagePrintingAvailability,
} from "./interfaces/card-language.interface";
import type { Result } from "./interfaces/result.interface";
import type { CardSearchScope, PlayingCard } from "./interfaces/card.interface";

export function isCardLanguage(value: unknown): value is CardLanguage {
  return CARD_LANGUAGES.includes(value as CardLanguage);
}

export function normalizeMatchLanguages(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Object.keys(LANGUAGE_LABELS)
    .filter((language) => value.includes(language))
    .sort();
}

export function collectionMatchLanguages({
  lang,
  matchAllLanguages,
  matchLanguages = [],
}: CollectionMatchLanguageSettings): string[] | null {
  if (!matchAllLanguages) return [lang];
  return matchLanguages.length > 0 ? matchLanguages : null;
}

export function collectionLanguageForMatching(
  { lang, matchAllLanguages, matchLanguages = [] }: CollectionMatchLanguageSettings,
  gameKey: string | undefined,
  gameLanguages: readonly string[] = [],
): string {
  if (!matchAllLanguages) return lang;
  const languages = matchLanguages.length > 0 ? matchLanguages : gameLanguages;
  if (languages.length === 0 || languages.includes(lang)) return lang;
  const gameDefaultLanguage = gameKey ? defaultCatalogLangOf(gameKey) : DEFAULT_CARD_LANGUAGE;
  return languages.includes(gameDefaultLanguage) ? gameDefaultLanguage : languages[0];
}

export function toggledMatchLanguages(
  matchLanguages: readonly string[],
  language: string,
): string[] {
  return matchLanguages.includes(language)
    ? matchLanguages.filter((selected) => selected !== language)
    : [...matchLanguages, language].sort();
}

export function matchLanguageOptionValues(settings: CollectionMatchLanguageSettings): string[] {
  return collectionMatchLanguages(settings) ?? [CARD_SEARCH_ALL_LANGUAGES];
}

export function matchLanguageCodes(languages: readonly string[]): string {
  const codes = languages
    .slice(0, MATCH_LANGUAGES_SUMMARY_MAX_CODES)
    .map((language) => language.toUpperCase())
    .join(", ");
  const hiddenCount = languages.length - MATCH_LANGUAGES_SUMMARY_MAX_CODES;
  return hiddenCount > 0 ? `${codes} +${hiddenCount}` : codes;
}

export function matchLanguageNames(
  settings: CollectionMatchLanguageSettings,
  everyLanguageLabel: string,
): string {
  return (
    collectionMatchLanguages(settings)
      ?.map((language) => LANGUAGE_LABELS[language] ?? language)
      .join(", ") ?? everyLanguageLabel
  );
}

export function matchLanguagesSummary(
  settings: CollectionMatchLanguageSettings,
  everyLanguageLabel: string,
): string {
  const languages = collectionMatchLanguages(settings);
  if (!languages) return everyLanguageLabel;
  if (languages.length === 1) return LANGUAGE_LABELS[languages[0]] ?? languages[0];
  return matchLanguageCodes(languages);
}

export function withMatchLanguageOptionToggled(
  settings: CollectionMatchLanguageSettings,
  option: string,
): Required<Pick<Collection, "matchAllLanguages" | "matchLanguages">> {
  const matchLanguages =
    option === CARD_SEARCH_ALL_LANGUAGES
      ? []
      : toggledMatchLanguages(collectionMatchLanguages(settings) ?? [], option);
  return { matchAllLanguages: true, matchLanguages };
}

export function collectionEditWithMatchLanguageToggled(
  collection: Collection,
  option: string,
): EditCollectionFormValues {
  const languageSettings = withMatchLanguageOptionToggled(collection, option);
  return {
    name: collection.name,
    lang: collectionLanguageForMatching(
      { lang: collection.lang, ...languageSettings },
      collection.game?.key,
    ),
    isPrivate: collection.isPrivate === true,
    ...languageSettings,
  };
}

export function cardSearchLanguageOfCollection(
  collections: Pick<Collection, "guid" | "lang">[] | undefined,
  collectionGuid: string | null | undefined,
): string {
  const collection = collections?.find(
    (candidate) => candidate.guid === collectionGuid,
  );
  return collection && isCardLanguage(collection.lang)
    ? collection.lang
    : CARD_SEARCH_ALL_LANGUAGES;
}

export function cardSearchLanguageOrCollectionDefault(
  requestedLanguage: string | null | undefined,
  collectionLanguage: string,
): string | undefined {
  if (requestedLanguage === CARD_SEARCH_ALL_LANGUAGES) return undefined;
  if (isCardLanguage(requestedLanguage)) return requestedLanguage;
  return isCardLanguage(collectionLanguage) ? collectionLanguage : undefined;
}

export function cardSearchScopeParams(scope: CardSearchScope): Record<string, string> {
  return "collectionGuid" in scope
    ? { collectionGuid: scope.collectionGuid }
    : { gameKey: scope.gameKey };
}

export function cardSearchScopeAllowsAllLanguages(scope: CardSearchScope): boolean {
  return "collectionGuid" in scope;
}

export function scanLanguage(scan: {
  language?: string | null;
  card: Pick<PlayingCard, "lang">;
}): string {
  return scan.language || scan.card.lang || DEFAULT_CARD_LANGUAGE;
}

export function cardSearchResultKey(card: Pick<PlayingCard, "id" | "lang">): string {
  return `${card.id}:${card.lang ?? ""}`;
}

export function cardSearchResultLabel(
  card: Pick<PlayingCard, "set" | "collectorNumber" | "lang">,
): string {
  const printing = `${card.set.toUpperCase()} #${card.collectorNumber}`;
  return card.lang ? `${printing} · ${card.lang.toUpperCase()}` : printing;
}

export function pickedCardLanguage(card: Pick<PlayingCard, "lang">): CardLanguage | null {
  return isCardLanguage(card.lang) ? card.lang : null;
}

export function cardLanguageFromText(
  value: string | null | undefined,
): CardLanguage | null {
  const text = value
    ?.normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, " ");
  if (!text) return null;
  if (isCardLanguage(text)) return text;
  return CARD_LANGUAGE_BY_TEXT.get(text) ?? null;
}

export function unrecognizedCardLanguages(values: (string | null | undefined)[]): string[] {
  const unrecognized = new Set<string>();
  for (const value of values) {
    const text = value?.trim();
    if (text && !cardLanguageFromText(text)) unrecognized.add(text);
  }
  return [...unrecognized];
}

export function gameReadsPrintedLanguage(gameKey: string): boolean {
  return (OCR_REGIONS_BY_GAME_KEY[gameKey] ?? []).some(
    (region) => region.field === "language",
  );
}

export function readPrintedLanguage(
  gameKey: string,
  languageLineText: string,
): string | null {
  const catalogLanguageByPrintedCode =
    PRINTED_LANGUAGE_CODES_BY_GAME_KEY[gameKey] ?? {};
  for (const token of languageLineText.split(/[^A-Za-z]+/)) {
    const catalogLanguage = catalogLanguageByPrintedCode[token];
    if (catalogLanguage) return catalogLanguage;
  }
  return null;
}

export async function checkLanguagePrintingAvailability(
  loadAvailability: () => Promise<Result<CardLanguagePrintingAvailability>>,
): Promise<boolean> {
  try {
    const result = await loadAvailability();
    return !result.success || result.data?.isAvailable !== false;
  } catch {
    return true;
  }
}
