import type { CardCondition } from "./card-condition.interface";
import type { PlayingCard } from "./card.interface";
import type { ScanSaveState } from "./scan-session-summary.interface";

export interface ScanSessionRecapEntry {
  scannedAt: number;
  saveState: ScanSaveState;
  card: PlayingCard | null;
  isFoil?: boolean;
  foilType?: string;
  stamp?: string;
  condition?: CardCondition;
}

export interface WrappedSlideShare {
  key: string;
  label: string;
  bg: string;
  count: number;
}

export interface WrappedSlideStats {
  totalCount: number;
  uniqueCount: number;
  totalValue: number;
  avgValue: number;
  hasPricing: boolean;
  mostValuable: { name: string; price: number } | null;
  sets: { name: string; count: number }[];
  rarities: WrappedSlideShare[];
  colors: WrappedSlideShare[];
}

export interface ScanSessionTopCard {
  scanIndex: number;
  card: PlayingCard;
  price: number;
}

export interface ScanSessionRecap {
  scanCount: number;
  unmatchedCount: number;
  cardsPerHour: number | null;
  activeMs: number;
  topCards: ScanSessionTopCard[];
  stats: WrappedSlideStats | null;
}

export type WrappedPace = "fast" | "medium" | "slow";

export type WrappedSlide =
  | { key: string; type: "intro" }
  | { key: string; type: "total"; count: number }
  | { key: string; type: "unique"; uniqueCount: number; totalCount: number }
  | { key: string; type: "set"; name: string; count: number }
  | { key: string; type: "rarity"; rarities: WrappedSlideShare[]; total: number }
  | { key: string; type: "color"; label: string; bg: string; count: number; total: number }
  | { key: string; type: "mvp"; name: string; price: number }
  | { key: string; type: "value"; totalValue: number; avgValue: number }
  | { key: string; type: "speed"; cardsPerHour: number | null; elapsedMs: number }
  | { key: string; type: "outro" };

export type WrappedStorySlide = Exclude<WrappedSlide, { type: "outro" }>;
