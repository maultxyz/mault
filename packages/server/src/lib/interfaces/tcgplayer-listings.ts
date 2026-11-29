import type { TcgplayerListing } from "@magic-vault/shared";

export interface TcgplayerListingDraft extends TcgplayerListing {
  prices: Set<number>;
  listedSentPrices: Set<number | null>;
}

export interface ListableCardState {
  isListed: boolean;
  sentPrice: number | null;
}

export interface TcgplayerListingCopy {
  scanId: string;
  isListed: boolean;
  price: number | null;
  sentPrice: number | null;
}

export interface TcgplayerPricesSentResult {
  updated: number;
  collectionGuids: string[];
}

export interface MarkedTcgplayerListed {
  updated: number;
  collectionGuids: string[];
}
