import type { z } from "zod";
import type { gamesExportSchema } from "../schemas/games-transfer.schema";

export type GamesExport = z.infer<typeof gamesExportSchema>;
export type ExportedGame = GamesExport["games"][number];

export interface GamesImportPlan {
  creates: ExportedGame[];
  updates: { guid: string; game: ExportedGame }[];
}
