import {
  REMEMBERED_GAMES_MAX_AGE_MS,
  REMEMBERED_GAMES_STORAGE_KEY,
} from "@/lib/constants/games";
import type { RememberedGames } from "@/lib/interfaces/games";
import type { Game } from "@magic-vault/shared";

export function readRememberedGames(): Game[] | undefined {
  try {
    const stored = localStorage.getItem(REMEMBERED_GAMES_STORAGE_KEY);
    if (!stored) return undefined;
    const remembered = JSON.parse(stored) as RememberedGames;
    const ageMs = Date.now() - remembered.savedAt;
    const isUsable =
      remembered.appVersion === __APP_VERSION__ &&
      ageMs >= 0 &&
      ageMs < REMEMBERED_GAMES_MAX_AGE_MS &&
      Array.isArray(remembered.games) &&
      remembered.games.length > 0;
    return isUsable ? remembered.games : undefined;
  } catch {
    return undefined;
  }
}

export function rememberGames(games: Game[]): void {
  try {
    const remembered: RememberedGames = {
      appVersion: __APP_VERSION__,
      savedAt: Date.now(),
      games,
    };
    localStorage.setItem(REMEMBERED_GAMES_STORAGE_KEY, JSON.stringify(remembered));
  } catch {
    forgetRememberedGames();
  }
}

export function forgetRememberedGames(): void {
  try {
    localStorage.removeItem(REMEMBERED_GAMES_STORAGE_KEY);
  } catch {}
}
