import {
  CARD_SEARCH_ALL_LANGUAGES,
  SCAN_SCOPE_GAME_KEY_FORM_FIELD,
  SCAN_SCOPE_LANG_FORM_FIELD,
} from "@magic-vault/shared";
import { languagesOfGame } from "../card-match-index";
import type { CollectionMatchScope } from "../interfaces/card-search";
import { matchScopeForGame } from "./match-scopes";
import { ADAPTERS_BY_GAME_KEY, resolveGameKeyAndLang } from "./resolve";

export async function resolveScanMatchScope(
  jwtClaims: string,
  collectionGuid: string | undefined,
  body: Record<string, unknown>,
): Promise<CollectionMatchScope | null> {
  if (collectionGuid) return resolveGameKeyAndLang(jwtClaims, collectionGuid);
  return gameOnlyScanMatchScope(body[SCAN_SCOPE_GAME_KEY_FORM_FIELD], body[SCAN_SCOPE_LANG_FORM_FIELD]);
}

export async function gameOnlyScanMatchScope(
  requestedGameKey: unknown,
  requestedLang: unknown,
): Promise<CollectionMatchScope | null> {
  if (typeof requestedGameKey !== "string" || !(requestedGameKey in ADAPTERS_BY_GAME_KEY)) {
    return null;
  }
  const gameScope = matchScopeForGame(requestedGameKey);
  if (requestedLang === CARD_SEARCH_ALL_LANGUAGES) {
    return { ...gameScope, matchAllLanguages: true };
  }
  if (typeof requestedLang !== "string") return gameScope;
  const gameLanguages = await languagesOfGame(requestedGameKey);
  return gameLanguages.includes(requestedLang) ? { ...gameScope, lang: requestedLang } : gameScope;
}
