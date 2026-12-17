import type { Game } from "@magic-vault/shared";

export function gamesMatchingSearch(games: Game[], search: string): Game[] {
  const query = search.trim().toLowerCase();
  if (!query) return games;
  return games.filter(
    (game) =>
      game.name.toLowerCase().includes(query) ||
      game.key.toLowerCase().includes(query),
  );
}
