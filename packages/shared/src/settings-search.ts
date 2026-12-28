import { SETTINGS_SEARCH_MAX_RESULTS } from "./constants/settings-search.constant";
import type { SettingsSearchText } from "./interfaces/settings-search.interface";

function foldSettingsSearchText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

function settingsSearchRank(entry: SettingsSearchText, query: string, words: readonly string[]): number | null {
  const title = foldSettingsSearchText(entry.title);
  if (title.startsWith(query)) return 0;
  if (words.every((word) => title.includes(word))) return 1;
  const titleAndContext = `${title} ${foldSettingsSearchText(entry.context)}`;
  if (words.every((word) => titleAndContext.includes(word))) return 2;
  const everything = `${titleAndContext} ${entry.otherTexts.map(foldSettingsSearchText).join(" ")}`;
  return words.every((word) => everything.includes(word)) ? 3 : null;
}

export function rankSettingsSearchEntries<T extends SettingsSearchText>(
  entries: readonly T[],
  rawQuery: string,
  maxResults = SETTINGS_SEARCH_MAX_RESULTS,
): T[] {
  const query = foldSettingsSearchText(rawQuery);
  if (!query) return [];
  const words = query.split(/\s+/);
  return entries
    .map((entry) => ({ entry, rank: settingsSearchRank(entry, query, words) }))
    .filter((match): match is { entry: T; rank: number } => match.rank !== null)
    .sort((first, second) => first.rank - second.rank)
    .slice(0, maxResults)
    .map((match) => match.entry);
}
