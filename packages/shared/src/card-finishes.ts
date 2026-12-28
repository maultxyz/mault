import {
  CARD_NAME_TRAILING_TAGS_PATTERN,
  FINISH_PATTERN_SUFFIX_PATTERN,
} from "./constants/card-finish.constant";
import type { CardFinish, PlayingCard, ScanFinishChoices } from "./interfaces/card.interface";

export function cardFoilTypeOptions(
  gameFoilTypes: string[],
  card: PlayingCard | null | undefined,
  currentFoilType?: string | null,
): string[] {
  const options = card?.foilTypes?.length ? card.foilTypes : gameFoilTypes;
  return currentFoilType && !options.includes(currentFoilType)
    ? [...options, currentFoilType]
    : options;
}

export function scanFinishChoices(
  card: PlayingCard | null | undefined,
  gameFoilTypes: string[],
  currentFoilType: string | null | undefined,
): ScanFinishChoices | null {
  if (!card) return null;
  const allowsNonFoil = !card.hasNoFoilPrinting && !card.foilOnlyFoilType;
  const foilTypes = cardFoilTypeOptions(gameFoilTypes, card, currentFoilType);
  return foilTypes.length > 0 && foilTypes.length + (allowsNonFoil ? 1 : 0) > 1 ? { allowsNonFoil, foilTypes } : null;
}

export function finishFamily(foilType: string): string {
  return foilType.replace(FINISH_PATTERN_SUFFIX_PATTERN, "");
}

export function scanFoilType(
  card: PlayingCard,
  sessionFoilType: string | null,
): string | null {
  if (!sessionFoilType) return card.foilOnlyFoilType ?? null;
  const family = finishFamily(sessionFoilType);
  if (sessionFoilType !== family) return sessionFoilType;
  const options = (card.foilTypes ?? []).filter(
    (foilType) => finishFamily(foilType) === family,
  );
  return options.length === 1 ? options[0] : sessionFoilType;
}

export function unresolvedFinishOptions(
  card: PlayingCard | null | undefined,
  { isFoil, foilType }: CardFinish,
): string[] {
  const listedFoilTypes = card?.foilTypes ?? [];
  if (!isFoil || !foilType || listedFoilTypes.includes(foilType)) return [];
  return listedFoilTypes.filter((option) => finishFamily(option) === foilType);
}

function cardListsFinish(card: PlayingCard, foilType: string): boolean {
  const family = finishFamily(foilType);
  return [card.foilOnlyFoilType, ...(card.foilTypes ?? [])].some(
    (option) => !!option && finishFamily(option) === family,
  );
}

export function cardIsKnownToLackFinish(
  card: PlayingCard,
  foilType: string,
): boolean {
  if (card.hasNoFoilPrinting) return true;
  if (!card.foilOnlyFoilType && !card.foilTypes?.length) return false;
  return !cardListsFinish(card, foilType);
}

function cardBaseName(name: string): string {
  return name.replace(CARD_NAME_TRAILING_TAGS_PATTERN, "").trim().toLowerCase();
}

export function withSessionFinishLeader<T extends PlayingCard>(
  cards: T[],
  sessionFoilType: string | null | undefined,
): T[] {
  const [leader] = cards;
  if (!sessionFoilType || !leader || !cardIsKnownToLackFinish(leader, sessionFoilType)) {
    return cards;
  }
  const leaderBaseName = cardBaseName(leader.name);
  const replacement = cards.find(
    (card) =>
      card !== leader &&
      cardBaseName(card.name) === leaderBaseName &&
      !card.hasNoFoilPrinting &&
      cardListsFinish(card, sessionFoilType),
  );
  return replacement
    ? [replacement, ...cards.filter((card) => card !== replacement)]
    : cards;
}
