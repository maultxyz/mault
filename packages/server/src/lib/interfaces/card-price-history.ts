import type { Transaction } from "../../db";
import type { cardPriceHistory } from "../../db/schema";
import type { CardPriceValues } from "./card-prices";

export type CardPriceHistoryWriter = Pick<Transaction, "insert">;

export type CardPriceHistoryRow = typeof cardPriceHistory.$inferSelect;

export interface CardPriceHistoryKey {
  gameKey: string;
  lang: string;
  cardId: string;
}

export interface ChangedCardPrices extends CardPriceHistoryKey, CardPriceValues {
  cardmarketProductId?: number | null;
  startsNewPriceBasis?: boolean;
}
