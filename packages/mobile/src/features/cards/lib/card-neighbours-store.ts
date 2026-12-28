import type { CardNeighbourReference, CardNeighbours } from "@/lib/interfaces/cards";

let listedCards: CardNeighbourReference[] = [];

export function rememberListedCards(cards: CardNeighbourReference[]): void {
  listedCards = cards;
}

export function cardNeighboursOf(scanId: string): CardNeighbours | null {
  const index = listedCards.findIndex((card) => card.scanId === scanId);
  if (index === -1 || listedCards.length < 2) return null;
  return { previous: listedCards[index - 1] ?? null, next: listedCards[index + 1] ?? null };
}
