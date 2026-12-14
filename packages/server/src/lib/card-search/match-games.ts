import { MATCH_GAME_KEYS_MAX } from "../constants/card-search";
import type {
  CardMatchSearchResult,
  CollectionMatchScope,
} from "../interfaces/card-search";
import { ADAPTERS_BY_GAME_KEY } from "./resolve";
import { closestGameResult } from "./match-scopes";
export { matchScopeForGame, matchScopesForGames, tagWithGame } from "./match-scopes";

export function parseMatchGameKeys(value: unknown): string[] {
  if (typeof value !== "string" || value.length === 0) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return [
    ...new Set(
      parsed.filter(
        (gameKey): gameKey is string =>
          typeof gameKey === "string" && gameKey in ADAPTERS_BY_GAME_KEY,
      ),
    ),
  ].slice(0, MATCH_GAME_KEYS_MAX);
}

export async function findBestMatchAcrossGames<
  T extends CardMatchSearchResult,
>(
  scopes: CollectionMatchScope[],
  search: (scope: CollectionMatchScope) => Promise<T>,
): Promise<{ result: T; scope: CollectionMatchScope }> {
  return closestGameResult(
    await Promise.all(
      scopes.map(async (scope) => ({ scope, result: await search(scope) })),
    ),
  );
}
