import type { ReviewGridCard } from "./interfaces/review-grid.interface";

export function orderReviewSwipeCards(
  cards: readonly ReviewGridCard[],
  sentToBackScanIds: readonly string[],
): ReviewGridCard[] {
  return [...cards].sort(
    (first, second) => sentToBackScanIds.lastIndexOf(first.scanId) - sentToBackScanIds.lastIndexOf(second.scanId),
  );
}

export function reviewSwipeCardKey(card: ReviewGridCard, sentToBackScanIds: readonly string[]): string {
  return `${card.scanId}:${sentToBackScanIds.filter((scanId) => scanId === card.scanId).length}`;
}
