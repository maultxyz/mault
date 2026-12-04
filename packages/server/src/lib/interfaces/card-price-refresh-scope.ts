export interface PriceSourceChanges {
  tcgplayerCategoryIds: number[];
  cardmarketGameIds: number[];
  hasCardKingdomChanges: boolean;
}

export interface CardPriceRefreshScope {
  gameKeysWithNewPrices: string[];
  gameKeysWithoutNewPrices: string[];
}
