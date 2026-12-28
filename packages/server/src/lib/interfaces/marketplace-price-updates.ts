import type { MarketplaceKey, MarketplacePriceUpdateOutcome, OrgPricing, ScannedCard } from "@magic-vault/shared";

export type MarketplaceListingPrices = (
  cards: ScannedCard[],
  sellPrices: ReadonlyMap<string, number | null>,
) => Map<string, number>;

export type MarketplacePriceUpdater = (orgId: string) => Promise<MarketplacePriceUpdateOutcome | null>;

export interface ListedCopyRow {
  guid: string;
  collection_id: number;
  collection_guid: string;
  collection_lang: string;
  game_key: string | null;
  game_name: string | null;
  [column: string]: unknown;
}

export interface ListedCopyPrices {
  currency: string;
  pricing: OrgPricing;
  checked: MarketplaceKey[];
  cards: ScannedCard[];
  rowsByGuid: Map<string, ListedCopyRow>;
  listingPrices: Map<string, number>[];
}

export interface MarketplacePriceFileCopy {
  card: ScannedCard;
  gameKey: string | null;
  gameName: string | null;
  price: number | null;
  needsNewPrice: boolean;
}
