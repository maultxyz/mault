import type { ExportableCard } from "@magic-vault/shared";

export type TcgplayerExportCard = ExportableCard & { scanId: string };

export interface TcgplayerExportListing {
  scanIds: string[];
  pricesByEntryKey: Record<string, number>;
  sentPrices: { card_ids: string[]; price: number }[];
}
