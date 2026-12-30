import type { manapoolPrices } from "../../db/schema";

export interface ManapoolSinglesPriceEntry {
  card_id: string;
  scryfall_id: string | null;
  tcgplayer_product_id: number | null;
  price_market: number | null;
  price_market_foil: number | null;
  url: string | null;
}

export interface ManapoolSinglesPriceFile {
  meta: { as_of: string };
  data: ManapoolSinglesPriceEntry[];
}

export interface ManapoolPriceSyncResult {
  prices: number;
  removed: number;
  skipped: boolean;
}

export type ManapoolPriceRow = typeof manapoolPrices.$inferSelect;
