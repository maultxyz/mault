import type { PlayingCard } from "./card.interface";
import type { PrintingMarkKey } from "./printing-regions.interface";

export interface StampTemplateRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  gridWidth: number;
  gridHeight: number;
}

export interface CardFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StampTemplate {
  stamp: string;
  gameKey: string;
  key: PrintingMarkKey;
  region: StampTemplateRegion;
  values: readonly number[];
  minimumScore: number;
  isOnlyOnCardsWithoutHp?: boolean;
  isPrintedText?: boolean;
  hasYellowBorder?: boolean;
  searchMargin?: number;
  searchScales?: readonly number[];
}

export type StampedCard = Pick<PlayingCard, "stamps" | "gameKey" | "toughness">;

export interface StampDetection {
  stamp: string;
  score: number;
  isStampDetected: boolean;
  gameKey?: string;
}
