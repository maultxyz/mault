import { downloadBlob } from "@/lib/download";
import { buildGamesExport, gamesExportFilename, serializeGamesExport, type Game } from "@magic-vault/shared";

export function downloadGamesExport(games: Game[], fileSlug: string): void {
  downloadBlob(
    new Blob([serializeGamesExport(buildGamesExport(games))], { type: "application/json" }),
    gamesExportFilename(fileSlug),
  );
}
