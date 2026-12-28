import { z } from "zod";
import { allExportAdapters, customExportTemplateGuid } from "../card-export";
import { BULK_SCAN_IDS_MAX } from "../constants/collection-cards.constant";
import { MARKETPLACE_KEYS } from "../constants/marketplaces.constant";
import { SCAN_PILE_EXPORT_MAX_CARDS } from "../constants/scan-pile.constant";

const exportFormatSchema = z
  .string()
  .refine(
    (format) =>
      allExportAdapters.some((adapter) => adapter.key === format) ||
      customExportTemplateGuid(format) !== null,
  );

export const storageLocationCsvExportRequestSchema = z.object({
  format: exportFormatSchema,
  combineDuplicates: z.boolean(),
  includesUnmatchedCards: z.boolean().optional(),
  listedOn: z.enum(MARKETPLACE_KEYS).nullable().optional(),
  scanIds: z.array(z.string()).max(BULK_SCAN_IDS_MAX).optional(),
});

export const collectionCsvExportRequestSchema = storageLocationCsvExportRequestSchema.extend({
  scanIds: z.array(z.string()).max(BULK_SCAN_IDS_MAX),
});

export const scanPileCsvExportRequestSchema = z.object({
  format: exportFormatSchema,
  combineDuplicates: z.boolean(),
  includesUnmatchedCards: z.boolean().optional(),
  cards: z
    .array(
      z.object({
        gameKey: z.string().min(1),
        lang: z.string().min(1),
        cardId: z.string().min(1),
        isFoil: z.boolean().optional(),
        foilType: z.string().optional(),
        stamp: z.string().optional(),
        condition: z.string().optional(),
        scannedAt: z.number().optional(),
      }),
    )
    .min(1)
    .max(SCAN_PILE_EXPORT_MAX_CARDS),
});

export type ScanPileCsvExportRequest = z.infer<typeof scanPileCsvExportRequestSchema>;
export type StorageLocationCsvExportRequest = z.infer<typeof storageLocationCsvExportRequestSchema>;
export type CollectionCsvExportRequest = z.infer<typeof collectionCsvExportRequestSchema>;
