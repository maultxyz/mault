import { z } from "zod";

const cardCatalogFileSchema = z.object({
  name: z.string().regex(/^[a-z0-9._-]+$/),
  bytes: z.number().int().nonnegative(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
});

const cardCatalogEntrySchema = z.object({
  gameKey: z.string().min(1),
  lang: z.string().min(1),
  cardCount: z.number().int().nonnegative(),
  sourceFingerprint: z.string(),
  exportedAt: z.string(),
  file: cardCatalogFileSchema,
});

export const cardCatalogManifestSchema = z.object({
  formatVersion: z.number().int(),
  generatedAt: z.string(),
  embeddingVersion: z.number().int(),
  printingMarkVersion: z.number().int(),
  games: z.array(
    z.object({
      gameKey: z.string().min(1),
      name: z.string(),
      file: cardCatalogFileSchema,
      catalogs: z.array(cardCatalogEntrySchema),
    }),
  ),
});
