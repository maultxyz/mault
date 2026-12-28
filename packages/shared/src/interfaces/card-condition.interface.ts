import type { PriceSource } from "./price-source.interface";

export type CardCondition = "NM" | "LP" | "MP" | "HP" | "DMG";

export type CardmarketCondition = "MT" | "NM" | "EX" | "GD" | "LP" | "PL" | "PO";

export type ConditionScale = "tcgplayer" | "cardmarket";

export type ConditionMultipliers = Record<CardCondition, number>;

export interface OrgPricing {
  source: PriceSource;
  conditionMultipliers: ConditionMultipliers;
}

export interface CardConditionFields {
  condition: CardCondition;
  cardmarketCondition: CardmarketCondition | null;
}

export interface CardConditionWriteRequest {
  condition?: unknown;
  cardmarketCondition?: unknown;
}

export interface CardConditionGradeOption {
  value: string;
  condition: CardCondition;
  cardmarketCondition: CardmarketCondition | null;
}
