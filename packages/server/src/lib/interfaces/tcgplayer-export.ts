export interface TcgplayerExportListing {
  scanIds: string[];
  pricesByEntryKey: Record<string, number>;
  sentPrices: { card_ids: string[]; price: number }[];
}
