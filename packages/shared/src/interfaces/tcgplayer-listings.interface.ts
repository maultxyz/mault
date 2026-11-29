import type { z } from "zod";
import type {
  TCGPLAYER_HAND_LISTING_ITEM_STATUSES,
  TCGPLAYER_LISTING_METHODS,
  TCGPLAYER_SYNC_MODES,
} from "../constants/tcgplayer-listings.constant";
import type {
  apiTcgplayerListingSchema,
  apiTcgplayerPricesSentBodySchema,
  apiTcgplayerRecentlyListedSchema,
} from "../schemas/public-api.schema";

export type TcgplayerListing = z.infer<typeof apiTcgplayerListingSchema>;

export type TcgplayerRecentlyListed = z.infer<typeof apiTcgplayerRecentlyListedSchema>;

export type TcgplayerSyncMode = (typeof TCGPLAYER_SYNC_MODES)[number];

export type TcgplayerPricesSentGroup = z.infer<typeof apiTcgplayerPricesSentBodySchema>["prices"][number];

export type TcgplayerListingMethod = (typeof TCGPLAYER_LISTING_METHODS)[number];

export type TcgplayerHandListingItemStatus = (typeof TCGPLAYER_HAND_LISTING_ITEM_STATUSES)[number];

export interface TcgplayerHandListingItem {
  skuId: string;
  productId: string | null;
  productName: string;
  setName: string;
  number: string;
  condition: string;
  price: number;
  marketPrice: number | null;
  quantityToAdd: number;
  cardIdsToMarkListed: string[];
  status: TcgplayerHandListingItemStatus;
}

export interface TcgplayerSyncPlan {
  rows: TcgplayerListing[];
  newCopyCount: number;
  priceUpdateCount: number;
  unmatchedCopyCount: number;
  missingPriceCount: number;
  mixedPriceCount: number;
  cardIdsToMarkListed: string[];
}
