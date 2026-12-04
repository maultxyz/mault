import type { PlayingCard } from "@magic-vault/shared";

export interface FoilPrintingGroup {
  lang: string;
  name: string;
  setCode: string;
}

export interface FoilPrintingCandidate {
  cardId: string;
  card: PlayingCard | null;
}

export interface FoilPrintingSelection<TCard extends PlayingCard = PlayingCard> {
  printing: TCard;
  lang: string;
}
