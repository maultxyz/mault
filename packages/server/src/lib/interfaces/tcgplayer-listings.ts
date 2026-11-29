import type { TcgplayerListing } from "@magic-vault/shared";

export interface TcgplayerListingDraft extends TcgplayerListing {
  prices: Set<number>;
}

export interface MarkedTcgplayerListed {
  updated: number;
  collectionGuids: string[];
}
