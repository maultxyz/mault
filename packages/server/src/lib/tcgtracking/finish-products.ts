import type { PlayingCard } from "@magic-vault/shared";
import type { TcgtrackingFinishProduct } from "../interfaces/tcgtracking";

export function tcgtrackingFinishProductsOf(card: PlayingCard): TcgtrackingFinishProduct[] {
  const finishProducts = (card.raw as { tcgtrackingFinishProducts?: unknown } | undefined)
    ?.tcgtrackingFinishProducts;
  return Array.isArray(finishProducts)
    ? (finishProducts as TcgtrackingFinishProduct[])
    : [];
}
