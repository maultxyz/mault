import type { TradeOfferCounterRequest } from "@magic-vault/shared";
import type { TradeOfferResponse } from "./trade-offers";

export interface CreateTradeOfferCounterInput {
  orgId: string;
  userId: string;
  tradeOfferGuid: string;
  request: TradeOfferCounterRequest;
  removeWantedCardsWhenPicked: boolean;
  createsPick: boolean;
}

export type CreateTradeOfferCounterResult =
  | { status: "countered"; counteredAt: string }
  | { status: "not-counterable" }
  | { status: "wanted-not-found" }
  | { status: "offered-not-found" };

export interface AnswerTradeOfferCounterInput {
  guestUserId: string;
  tradeOfferGuid: string;
}

export type AnswerTradeOfferCounterResult =
  | { status: "answered"; orgId: string; response: TradeOfferResponse; pickGuid: string | null }
  | { status: "not-found" }
  | { status: "cards-unavailable" };
