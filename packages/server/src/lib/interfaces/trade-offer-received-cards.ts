export interface AddTradeOfferOfferedCardsInput {
  orgId: string;
  userId: string;
  tradeOfferGuid: string;
  collectionGuid: string;
}

export type AddTradeOfferOfferedCardsResult =
  | { status: "added"; addedCount: number; collectionGuid: string }
  | { status: "collection-not-found" }
  | { status: "unavailable" }
  | { status: "wrong-game" };
