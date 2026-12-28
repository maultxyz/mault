import type { PlayingCard, TokenBack } from "./interfaces/card.interface";
import type { TokenBackCopy, TokenBackReviewPatch } from "./interfaces/token-backs.interface";

export function tokenBackOf(
  card: Pick<PlayingCard, "tokenBacks"> | null | undefined,
  stamp: string | null | undefined,
): TokenBack | null {
  return (stamp && card?.tokenBacks?.find((tokenBack) => tokenBack.name === stamp)) || null;
}

export function needsTokenBackChoice({ card, stamp, reviewed }: TokenBackCopy): boolean {
  return !!card?.tokenBacks?.length && !stamp && !reviewed;
}

export function tokenBackReviewPatch(
  card: Pick<PlayingCard, "tokenBacks"> | null | undefined,
  stamp: string | null | undefined,
): TokenBackReviewPatch {
  return tokenBackOf(card, stamp) ? { reviewed: true, lowConfidenceMatch: false } : {};
}
