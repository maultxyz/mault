import { LOOKING_FOR_CARDS_MAX } from "./constants/looking-for-list.constant";
import type { LookingForCard, LookingForCardRef } from "./interfaces/looking-for-list.interface";

export function lookingForCardKey(card: LookingForCardRef): string {
  return `${card.gameKey}|${card.lang}|${card.cardId}`;
}

export function toLookingForCardRef(card: LookingForCardRef): LookingForCardRef {
  return { gameKey: card.gameKey, lang: card.lang, cardId: card.cardId };
}

export function withoutRepeatedLookingForCards<Card extends LookingForCardRef>(cards: Card[]): Card[] {
  const seenKeys = new Set<string>();
  return cards.filter((card) => {
    const key = lookingForCardKey(card);
    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    return true;
  });
}

export function canAddLookingForCard(cards: LookingForCardRef[], candidate: LookingForCardRef): boolean {
  return (
    cards.length < LOOKING_FOR_CARDS_MAX &&
    !cards.some((card) => lookingForCardKey(card) === lookingForCardKey(candidate))
  );
}

export function lookingForCardSubtitle(card: LookingForCard): string {
  return [
    card.setName || card.setCode.toUpperCase(),
    card.collectorNumber ? `#${card.collectorNumber}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function lookingForCardsInTrade<Card extends LookingForCardRef>(
  listCards: Card[],
  tradedCards: LookingForCardRef[],
): Card[] {
  const tradedKeys = new Set(tradedCards.map(lookingForCardKey));
  return listCards.filter((card) => tradedKeys.has(lookingForCardKey(card)));
}

export function withoutLookingForCards<Card extends LookingForCardRef>(
  listCards: Card[],
  removedCards: LookingForCardRef[],
): Card[] {
  const removedKeys = new Set(removedCards.map(lookingForCardKey));
  return listCards.filter((card) => !removedKeys.has(lookingForCardKey(card)));
}
