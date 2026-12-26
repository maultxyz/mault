import type {
  InPersonTradeQuoteRequest,
  InPersonTradeRequest,
  OrgPricing,
  PlayingCard,
} from "@magic-vault/shared";
import type { OwnedCardSearchRow } from "./owned-card-search";
import type { TradeOfferResponse } from "./trade-offers";

export interface InPersonTradeCollection {
  id: number;
  guid: string | null;
  lang: string;
  gameKey: string;
}

export interface RecordInPersonTradeInput {
  orgId: string;
  userId: string;
  request: InPersonTradeRequest;
}

export type RecordInPersonTradeResult =
  | {
      status: "recorded";
      guid: string;
      removal: TradeOfferResponse;
      receiveCollectionGuid: string | null;
      addedCount: number;
    }
  | { status: "collection-not-found" }
  | { status: "given-not-found" }
  | { status: "received-not-found" };

export type ReceivedTradeCard = InPersonTradeQuoteRequest["received"][number];

export interface InPersonTradeGivenCopyRow extends OwnedCardSearchRow {
  condition: string;
  foil_type: string | null;
  stamp: string | null;
  language: string | null;
  copy_count: number;
}

export interface InsertReceivedTradeCardsInput {
  orgId: string;
  userId: string;
  collection: InPersonTradeCollection;
  received: ReceivedTradeCard[];
  catalogCards: Map<string, PlayingCard>;
  partnerName: string | null;
  receivedAt: Date;
  pricing: OrgPricing;
}
