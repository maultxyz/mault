import type { IN_PERSON_TRADE_SIDES } from "../constants/in-person-trade-scan.constant";
import type { CardCondition } from "./card-condition.interface";
import type { OwnedCardSearchResult } from "./owned-card-search.interface";

export type InPersonTradeSide = (typeof IN_PERSON_TRADE_SIDES)[number];

export interface InPersonTradeGivenCopy extends OwnedCardSearchResult {
  condition: CardCondition;
  foilType: string | null;
  stamp: string | null;
  language: string | null;
  isSamePrinting: boolean;
  copyCount: number;
}

export type InPersonTradeGivenCopyChoice =
  | { kind: "not-owned" }
  | { kind: "add"; copy: InPersonTradeGivenCopy }
  | { kind: "choose"; copies: InPersonTradeGivenCopy[] };

export interface ScannedTradeCardFinishInput {
  gameKey: string;
  fallbackFoilTypes: string[];
  isFoilStarDetectionEnabled: boolean;
}

export interface AddedInPersonTradeCard<T> {
  cards: T[];
  isAdded: boolean;
}
