import { z } from "zod";
import { GAMES_EXPORT_FORMAT_VERSION } from "../constants/games-transfer.constant";
import { GAME_FIELD_TYPES, GAME_KEY_PATTERN } from "../constants/games.constant";

const exportedFieldSchema = z.object({
  field: z.string().trim().min(1),
  label: z.string().trim().min(1),
  type: z.enum(GAME_FIELD_TYPES),
  path: z.string().trim().min(1),
  options: z
    .array(z.object({ value: z.string().min(1), label: z.string().min(1) }))
    .optional(),
  missingCountsAsZero: z.boolean().optional(),
  isDeprecated: z.boolean().optional(),
});

const exportedGameSchema = z.object({
  key: z.string().trim().regex(GAME_KEY_PATTERN),
  name: z.string().trim().min(1),
  apiDocsUrl: z.string().trim().url().nullable().default(null),
  cardThickness: z.number().positive().nullable().default(null),
  isActive: z.boolean().default(true),
  fieldDefinitions: z
    .array(exportedFieldSchema)
    .min(1)
    .refine(
      (fields) => new Set(fields.map((f) => f.field)).size === fields.length,
    ),
  deprecatedDefaultFields: z.array(z.string()).optional(),
});

export const gamesExportSchema = z.object({
  formatVersion: z.literal(GAMES_EXPORT_FORMAT_VERSION),
  games: z
    .array(exportedGameSchema)
    .min(1)
    .refine(
      (games) => new Set(games.map((g) => g.key)).size === games.length,
    ),
});
