import { downloadCardmarketProductsWithRetries } from "../cardmarket-catalog";
import { correctedCardmarketIds } from "../cardmarket-links";
import { TCGTRACKING_NO_CARDMARKET_PRODUCT_ID } from "../constants/tcgtracking";
import type { SyncSourceCard } from "../interfaces/card-search";
import type { TcgtrackingLinkData, TcgtrackingProduct } from "../interfaces/tcgtracking";

type CardmarketLinkedData = TcgtrackingLinkData & { product?: TcgtrackingProduct };

function withCardmarketId(
  data: CardmarketLinkedData,
  cardmarketId: number | null,
): CardmarketLinkedData {
  return data.product
    ? { ...data, product: { ...data.product, cardmarket_id: cardmarketId } }
    : { ...data, tcgtrackingCardmarketId: cardmarketId ?? TCGTRACKING_NO_CARDMARKET_PRODUCT_ID };
}

export async function correctCardmarketProducts(
  cards: SyncSourceCard[],
  cardmarketGameId: number,
  addLog: (message: string) => void,
  signal?: AbortSignal,
  sourceCardmarketIdAt: (index: number) => number | null = () => null,
): Promise<void> {
  const products = await downloadCardmarketProductsWithRetries(cardmarketGameId, signal);
  const links = cards.flatMap((card, index) => {
    const data = JSON.parse(card.data) as CardmarketLinkedData;
    const cardmarketId = data.product
      ? data.product.cardmarket_id
      : (data.tcgtrackingCardmarketId ?? sourceCardmarketIdAt(index));
    return cardmarketId
      ? [{ key: card.id, name: card.name, set: card.setCode, cardmarketId }]
      : [];
  });
  const correctedIds = correctedCardmarketIds(links, products);
  for (const card of cards) {
    const cardmarketId = correctedIds.get(card.id);
    if (cardmarketId === undefined) continue;
    card.data = JSON.stringify(withCardmarketId(JSON.parse(card.data), cardmarketId));
  }
  const refusedCount = [...correctedIds.values()].filter((id) => id === null).length;
  addLog(
    `Cardmarket: ${correctedIds.size - refusedCount} products corrected, ${refusedCount} refused by name.`,
  );
}
