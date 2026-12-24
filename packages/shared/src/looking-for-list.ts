import {
  DEFAULT_LOOKING_FOR_CARD_SORT,
  LOOKING_FOR_CARDS_MAX,
  LOOKING_FOR_PAGE_SIZE,
} from "./constants/looking-for-list.constant";
import type {
  LookingForCard,
  LookingForCardAddition,
  LookingForCardRef,
  LookingForCardsRequest,
  LookingForGameCount,
  LookingForManagedCard,
} from "./interfaces/looking-for-list.interface";

export const DEFAULT_LOOKING_FOR_CARDS_REQUEST: LookingForCardsRequest = {
  search: "",
  gameKey: null,
  sort: DEFAULT_LOOKING_FOR_CARD_SORT,
  page: 1,
  pageSize: LOOKING_FOR_PAGE_SIZE,
};

export function lookingForCardsSearchParams(request: LookingForCardsRequest): Record<string, string> {
  return {
    ...(request.search ? { search: request.search } : {}),
    ...(request.gameKey ? { game: request.gameKey } : {}),
    sort: request.sort,
    page: String(request.page),
    pageSize: String(request.pageSize),
  };
}

export function lookingForListedCount(games: LookingForGameCount[]): number {
  return games.reduce((total, game) => total + game.count, 0);
}

export function toLookingForCardAddition(card: LookingForManagedCard): LookingForCardAddition {
  return {
    ...toLookingForCardRef(card),
    position: card.position,
    addedAt: card.addedAt,
    ...(card.mostWantedRank === null ? {} : { mostWantedRank: card.mostWantedRank }),
  };
}

export function mostWantedCardsAfterToggle(
  mostWanted: LookingForManagedCard[],
  card: LookingForCard,
): LookingForManagedCard[] {
  const remaining = withoutLookingForCards(mostWanted, [card]);
  if (remaining.length < mostWanted.length) return remaining;
  return [
    ...mostWanted,
    {
      ...card,
      rarity: "",
      largeImageUrl: card.imageUrl,
      position: 0,
      addedAt: new Date().toISOString(),
      mostWantedRank: mostWanted.length + 1,
      marketPrice: null,
    },
  ];
}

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

export function withoutLookingForCards<Card extends LookingForCardRef>(
  listCards: Card[],
  removedCards: LookingForCardRef[],
): Card[] {
  const removedKeys = new Set(removedCards.map(lookingForCardKey));
  return listCards.filter((card) => !removedKeys.has(lookingForCardKey(card)));
}
