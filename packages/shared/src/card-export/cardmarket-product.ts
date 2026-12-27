import type { PlayingCard } from "../interfaces/card.interface";
import { tokenBackOf } from "../token-backs";

interface CardmarketLinkedRaw {
  cardmarket_id?: number | null;
  englishPrintingCardmarketId?: number | null;
  tcgtrackingCardmarketId?: number;
  product?: { cardmarket_id?: number | null };
  pricing?: { cardmarket?: { idProduct?: number } };
  externalLinks?: { cardmarketId?: number };
}

export function cardmarketProductIdOf(
  card: PlayingCard,
  isFoil: boolean,
  stamp?: string | null,
): number | null {
  const tokenBack = tokenBackOf(card, stamp);
  if (tokenBack) return tokenBack.cardmarketProductId ?? null;
  const finishPrice = isFoil ? card.cardmarketPriceFoil : card.cardmarketPrice;
  const otherFinishPrice = isFoil ? card.cardmarketPrice : card.cardmarketPriceFoil;
  const pricedProductId = finishPrice?.productId ?? otherFinishPrice?.productId;
  if (pricedProductId != null) return pricedProductId;
  const raw = card.raw as CardmarketLinkedRaw | undefined;
  const linkedProductId =
    raw?.tcgtrackingCardmarketId ??
    raw?.product?.cardmarket_id ??
    raw?.cardmarket_id ??
    raw?.englishPrintingCardmarketId ??
    raw?.pricing?.cardmarket?.idProduct ??
    raw?.externalLinks?.cardmarketId;
  return linkedProductId || null;
}
