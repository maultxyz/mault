import type { MarketplacePriceUpdateOutcome, ScannedCard } from "@magic-vault/shared";
import type { Context } from "hono";
import type { AppEnv } from "../../middleware/auth";

export type MarketplaceListingPrices = (
  cards: ScannedCard[],
  sellPrices: ReadonlyMap<string, number | null>,
) => Map<string, number>;

export type MarketplacePriceUpdater = (c: Context<AppEnv>) => Promise<MarketplacePriceUpdateOutcome | null>;

export interface ListedCopyRow {
  guid: string;
  collection_id: number;
  collection_guid: string;
  collection_lang: string;
  game_key: string | null;
  [column: string]: unknown;
}
