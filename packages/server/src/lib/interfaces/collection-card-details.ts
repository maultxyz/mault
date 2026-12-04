import type { PlayingCard, PlayingCardWithDistance } from "@magic-vault/shared";

export interface CardScanOriginRow {
  userId: string | null;
  scannedAt: Date;
  deviceGuid: string | null;
  deviceName: string | null;
  deviceIsDeleted: boolean | null;
}

export interface CardAlternativeMatchesRow {
  card: PlayingCard;
  alternativeMatches: PlayingCardWithDistance[];
  gameKey: string | null;
  lang: string;
}
