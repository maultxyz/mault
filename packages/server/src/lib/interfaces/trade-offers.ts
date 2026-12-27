import type {
  StorageLocationCard,
  TradeOfferRequest,
  TradeOfferStatus,
  TradeOffersChangedEvent,
  TradeOfferWantedPlacement,
} from "@magic-vault/shared";
import type { tradeOffers } from "../../db/schema";
import type { PublicCardBrowseScope } from "./public-cards";

export type TradeOfferRow = typeof tradeOffers.$inferSelect;

export interface CreateTradeOfferInput {
  scope: TradeOfferScope;
  request: TradeOfferRequest;
  guestKeyHash: string;
  guestUserId: string | null;
}

export interface ClaimGuestTradeOffersInput {
  guestUserId: string;
  guestKeyHash: string;
}

export type CreateTradeOfferResult =
  | { status: "created"; guid: string; changed: TradeOffersChangedEvent }
  | { status: "guest-limit-reached" }
  | { status: "account-required" }
  | { status: "wanted-not-found" }
  | { status: "offered-not-found" };

export interface PublicTradeOfferLink {
  scope: TradeOfferScope;
  allowsTradeOffers: boolean;
  showsPrices: boolean;
  requiresGuestContact: boolean;
  requiresGuestAccount: boolean;
}

export type TradeOfferScope =
  | { kind: "collection"; orgId: string; collectionId: number }
  | { kind: "storage"; orgId: string; locationId: number }
  | { kind: "catalog"; orgId: string; catalogId: number; browseScope: PublicCardBrowseScope };

export interface TradeOfferScopeColumns {
  collectionId: number | null;
  storageLocationId: number | null;
  shopCatalogId: number | null;
}

export interface TradeOfferResponse {
  removedCards: { scanId: string; collectionGuid: string }[];
  imageKeys: (string | null)[];
}

export interface RemoveTradeOfferWantedCardsInput {
  orgId: string;
  userId: string;
  tradeOfferGuid: string;
  guestName: string;
  scanIds: string[];
}

export interface RespondToTradeOfferInput {
  orgId: string;
  userId: string;
  tradeOfferGuid: string;
  status: Exclude<TradeOfferStatus, "pending">;
  removeWantedCardsWhenPicked: boolean;
  createsPick: boolean;
}

export interface CreateTradeOfferPickInput {
  orgId: string;
  userId: string;
  tradeOfferGuid: string;
  guestName: string;
  scanIds: string[];
  pickName: string | undefined;
}

export type RespondToTradeOfferResult =
  | { status: "responded"; response: TradeOfferResponse; pickFor: { guestName: string; scanIds: string[] } | null }
  | { status: "not-pending" }
  | { status: "cards-held"; heldScanIds: string[] }
  | { status: "cards-gone"; goneScanIds: string[] };

export interface DeclineUnavailableTradeOffersInput {
  orgId: string;
  userId: string;
  tradeOfferGuids: string[];
}

export interface PickTradeOfferCardsInput {
  orgId: string;
  userId: string;
  tradeOfferGuid: string;
  pickedScanIds: string[] | "all";
}

export type PickTradeOfferCardsResult =
  | { status: "picked"; response: TradeOfferResponse; remainingScanIds: string[] }
  | { status: "not-found" }
  | { status: "nothing-to-pick" };

export interface CurrentTradeOfferWantedCards {
  cardsByScanId: Map<string, StorageLocationCard>;
  placementsByScanId: Map<string, TradeOfferWantedPlacement>;
}

export interface OwnerTradeOffersPage {
  limit: number;
  offset: number;
}
