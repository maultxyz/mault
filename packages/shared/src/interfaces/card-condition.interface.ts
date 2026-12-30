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

export interface ConditionGradeChoice {
  value: string;
  label: string;
  fields: CardConditionFields;
}

export interface ConditionGradeCopy {
  condition?: string | null;
  cardmarketCondition?: string | null;
}

export interface ConditionFacetCount {
  key: string;
  count: number;
}

export interface ConditionFacets {
  conditions?: ConditionFacetCount[];
  cardmarketConditions?: ConditionFacetCount[];
}

export interface ConditionFacetOption {
  key: string;
  label: string;
  count?: number;
}

export interface ConditionGrades {
  scale: ConditionScale;
  choices: ConditionGradeChoice[];
  gradeOf: (copy: ConditionGradeCopy) => string;
  labelOf: (copy: ConditionGradeCopy) => string;
  labelOfGrade: (grade: string) => string;
  fieldsOfGrade: (grade: string) => CardConditionFields | null;
  facetOptions: (facets: ConditionFacets | null | undefined) => ConditionFacetOption[];
  activityLabel: (value: string) => string;
}

export interface ConditionGradeLabels {
  tcgplayer: (condition: CardCondition) => string;
  cardmarket: (condition: CardmarketCondition) => string;
}
