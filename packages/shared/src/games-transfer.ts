import { GAMES_EXPORT_FORMAT_VERSION } from "./constants/games-transfer.constant";
import { buildFieldDefinition } from "./game-field-definitions";
import type { Game, GameInput } from "./interfaces/games.interface";
import type { ExportedGame, GamesExport, GamesImportPlan } from "./interfaces/games-transfer.interface";
import { gamesExportSchema } from "./schemas/games-transfer.schema";

export function buildGamesExport(games: Game[]): GamesExport {
  return {
    formatVersion: GAMES_EXPORT_FORMAT_VERSION,
    games: games.map((g) => ({
      key: g.key,
      name: g.name,
      apiDocsUrl: g.apiDocsUrl,
      cardThickness: g.cardThickness,
      isActive: g.isActive,
      fieldDefinitions: g.fieldDefinitions.map((f) => ({
        field: f.field,
        label: f.label,
        type: f.type,
        path: f.path,
        ...(f.options?.length ? { options: f.options } : {}),
        ...(f.missingCountsAsZero ? { missingCountsAsZero: true } : {}),
        ...(f.isDeprecated ? { isDeprecated: true } : {}),
      })),
      ...(g.deprecatedDefaultFields?.length ? { deprecatedDefaultFields: g.deprecatedDefaultFields } : {}),
    })),
  };
}

export function parseGamesExport(text: string): GamesExport {
  return gamesExportSchema.parse(JSON.parse(text));
}

export function gameInputFromExport(game: ExportedGame): GameInput {
  return {
    key: game.key,
    name: game.name,
    apiDocsUrl: game.apiDocsUrl,
    cardThickness: game.cardThickness,
    isActive: game.isActive,
    fieldDefinitions: game.fieldDefinitions.map(buildFieldDefinition),
    ...(game.deprecatedDefaultFields ? { deprecatedDefaultFields: game.deprecatedDefaultFields } : {}),
  };
}

export function planGamesImport(
  data: GamesExport,
  existing: Game[],
): GamesImportPlan {
  const byKey = new Map(existing.map((g) => [g.key, g]));
  return {
    creates: data.games.filter((g) => !byKey.has(g.key)),
    updates: data.games.flatMap((g) => {
      const target = byKey.get(g.key);
      return target ? [{ guid: target.guid, game: g }] : [];
    }),
  };
}

export function serializeGamesExport(data: GamesExport): string {
  return JSON.stringify(data, null, 2);
}

export function gamesExportFilename(fileSlug: string): string {
  return `magic-vault-games-${fileSlug}.json`;
}

export function gamesMatchingSearch(games: Game[], search: string): Game[] {
  const query = search.trim().toLowerCase();
  if (!query) return games;
  return games.filter(
    (game) =>
      game.name.toLowerCase().includes(query) ||
      game.key.toLowerCase().includes(query),
  );
}
