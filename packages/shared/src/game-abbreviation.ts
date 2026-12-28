import {
  GAME_ABBREVIATION_FALLBACK_LENGTH,
  GAME_ABBREVIATIONS,
} from "./constants/game-abbreviation.constant";
import { collectionMatchLanguages, matchLanguageCodes } from "./card-language";
import type { Collection } from "./interfaces/collections.interface";

export function gameAbbreviation(gameKey: string): string {
  return (
    GAME_ABBREVIATIONS[gameKey] ??
    gameKey.slice(0, GAME_ABBREVIATION_FALLBACK_LENGTH).toUpperCase()
  );
}

export function collectionGameLabel(
  collection: Pick<Collection, "game" | "lang" | "matchAllLanguages" | "matchLanguages">,
  everyLanguageLabel: string,
): string {
  const languages = collectionMatchLanguages(collection);
  const languageLabel = languages ? matchLanguageCodes(languages) : everyLanguageLabel;
  return collection.game
    ? `${gameAbbreviation(collection.game.key)} · ${languageLabel}`
    : languageLabel;
}
