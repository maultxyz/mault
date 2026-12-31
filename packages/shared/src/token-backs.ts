import { TOKEN_BACK_LABEL_PATTERN } from "./constants/token-backs.constant";
import type { PlayingCard, TokenBack, TokenBackLabelParts } from "./interfaces/card.interface";
import type { TokenBackCopy, TokenBackReviewPatch } from "./interfaces/token-backs.interface";

export function tokenBackOf(
  card: Pick<PlayingCard, "tokenBacks"> | null | undefined,
  stamp: string | null | undefined,
): TokenBack | null {
  return (stamp && card?.tokenBacks?.find((tokenBack) => tokenBack.name === stamp)) || null;
}

export function tokenBackLabelParts(label: string): TokenBackLabelParts {
  const match = TOKEN_BACK_LABEL_PATTERN.exec(label.trim());
  if (!match) return { name: label, number: null, detail: null };
  return { name: match[1], number: match[2], detail: match[3] ?? null };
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
