import type { PlayingCard } from "./card.interface";

export interface TokenBackCopy {
  card: Pick<PlayingCard, "tokenBacks"> | null | undefined;
  stamp?: string | null;
  reviewed?: boolean;
}

export interface TokenBackReviewPatch {
  reviewed?: boolean;
  lowConfidenceMatch?: boolean;
}

export type CardStampLabelKeys =
  | { label: "stamp"; none: "stampNone" }
  | { label: "edition"; none: "editionNone" }
  | { label: "tokenBackLabel"; none: "tokenBackNone" };
