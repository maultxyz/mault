import {
  CARD_DUPLICATES_SORT_FIELD,
  CARD_SORT_KEY_SEPARATOR,
  CARD_SORT_KEYS_MAX,
  DEFAULT_CARD_SORT,
} from "./constants/collection-cards.constant";
import type { CardSortDirection } from "./interfaces/collection-cards.interface";

export function splitCardSortKeys(sortKey: string | null): string[] {
  if (!sortKey) return [];
  return sortKey
    .split(CARD_SORT_KEY_SEPARATOR)
    .filter((part) => part && part !== DEFAULT_CARD_SORT)
    .slice(0, CARD_SORT_KEYS_MAX);
}

export function primaryCardSortKey(sortKey: string | null): string | null {
  return splitCardSortKeys(sortKey)[0] ?? null;
}

export function thenCardSortKey(sortKey: string | null): string | null {
  return splitCardSortKeys(sortKey)[1] ?? null;
}

export function cardSortKeyField(sortKey: string): string {
  return sortKey.slice(0, sortKey.lastIndexOf("-"));
}

export function joinCardSortKeys(primary: string | null, then: string | null): string {
  if (!primary || primary === DEFAULT_CARD_SORT) return DEFAULT_CARD_SORT;
  const usesThen =
    !!then &&
    then !== DEFAULT_CARD_SORT &&
    cardSortKeyField(then) !== cardSortKeyField(primary) &&
    cardSortKeyField(primary) !== CARD_DUPLICATES_SORT_FIELD &&
    cardSortKeyField(then) !== CARD_DUPLICATES_SORT_FIELD;
  return usesThen ? `${primary}${CARD_SORT_KEY_SEPARATOR}${then}` : primary;
}

export function cardSortDirectionForField(
  sortKey: string | null,
  fieldPath: string,
): CardSortDirection | null {
  const primary = primaryCardSortKey(sortKey);
  if (primary === `${fieldPath}-asc`) return "asc";
  if (primary === `${fieldPath}-desc`) return "desc";
  return null;
}

export function thenCardSortDirectionForField(
  sortKey: string | null,
  fieldPath: string,
): CardSortDirection | null {
  const then = thenCardSortKey(sortKey);
  if (then === `${fieldPath}-asc`) return "asc";
  if (then === `${fieldPath}-desc`) return "desc";
  return null;
}

export function offersThenCardSort(sortKey: string | null): boolean {
  const primary = primaryCardSortKey(sortKey);
  return !!primary && cardSortKeyField(primary) !== CARD_DUPLICATES_SORT_FIELD;
}

export function nextThenCardSortKeyForField(sortKey: string | null, fieldPath: string): string {
  const primary = primaryCardSortKey(sortKey);
  const currentDirection = thenCardSortDirectionForField(sortKey, fieldPath);
  if (currentDirection === null) return joinCardSortKeys(primary, `${fieldPath}-asc`);
  if (currentDirection === "asc") return joinCardSortKeys(primary, `${fieldPath}-desc`);
  return joinCardSortKeys(primary, null);
}

export function nextCardSortKeyForField(sortKey: string | null, fieldPath: string): string {
  const currentDirection = cardSortDirectionForField(sortKey, fieldPath);
  const then = thenCardSortKey(sortKey);
  if (currentDirection === null) return joinCardSortKeys(`${fieldPath}-asc`, then);
  if (currentDirection === "asc") return joinCardSortKeys(`${fieldPath}-desc`, then);
  return DEFAULT_CARD_SORT;
}
