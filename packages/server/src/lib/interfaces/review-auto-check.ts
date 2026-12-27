import type {
  PlayingCard,
  ReviewAutoCheckClientInput,
  ReviewAutoCheckDecision,
} from "@magic-vault/shared";

export interface ReviewAutoCheckRequestContext {
  jwtClaims: string;
  orgId: string;
  collectionGuid: string;
  scanIds: string[];
  clientInputs: ReviewAutoCheckClientInput[];
  usesClientEmbeddings: boolean;
  usesClientOcrReadouts: boolean;
  keepsUnpairedTokensForReview: boolean;
}

export interface ReviewAutoCheckRowInputs {
  embedding: number[] | null;
  ocrReadouts: ReviewAutoCheckClientInput["ocrReadouts"] | null;
}

export interface ReviewAutoCheckRow {
  scanId: string;
  cardId: string;
  cardLang: string | null;
  stamp: string | null;
  card: PlayingCard;
  alternativeMatches: PlayingCard[] | null;
  gameKey: string | null;
  lang: string;
  matchAllLanguages: boolean;
  matchLanguages: string[];
  capturedImageKey: string | null;
  capturedImageDataUrl: string | null;
}

export interface CheckedReviewAutoCheckRow {
  row: ReviewAutoCheckRow;
  decision: ReviewAutoCheckDecision;
}
