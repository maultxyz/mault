import {
  CARD_LANGUAGES,
  CARD_SEARCH_ALL_LANGUAGES,
  DEFAULT_CARD_LANGUAGE,
} from "./constants/card-language.constant";
import type { Collection } from "./interfaces/collections.interface";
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
  const text = value?.trim().toLowerCase();
  if (!text) return null;
  if (isCardLanguage(text)) return text;
  const byName: Record<string, CardLanguage> = {
    english: "en",
    german: "de",
    deutsch: "de",
    french: "fr",
    francais: "fr",
    italian: "it",
    italiano: "it",
    spanish: "es",
    espanol: "es",
    portuguese: "pt",
    japanese: "ja",
    korean: "ko",
    russian: "ru",
    "chinese simplified": "zhs",
    "simplified chinese": "zhs",
    "chinese traditional": "zht",
    "traditional chinese": "zht",
  };
  return byName[text] ?? null;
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
