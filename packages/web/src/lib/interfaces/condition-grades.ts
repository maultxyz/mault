import type {
  CardCondition,
  CardConditionFields,
  ConditionScale,
} from "@magic-vault/shared";
import type { ReactNode } from "react";

export interface ConditionScaleProviderProps {
  value: ConditionScale;
  children: ReactNode;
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

export interface ConditionGrades {
  scale: ConditionScale;
  choices: ConditionGradeChoice[];
  gradeOf: (copy: ConditionGradeCopy) => string;
  labelOf: (copy: ConditionGradeCopy) => string;
  labelOfGrade: (grade: string) => string;
  labelOfUsCondition: (condition: CardCondition) => string;
  fieldsOfGrade: (grade: string) => CardConditionFields | null;
  facetOptions: (facets: ConditionFacets | null | undefined) => ConditionFacetOption[];
  activityLabel: (value: string) => string;
}

export interface ConditionFacets {
  conditions?: { key: string; count: number }[];
  cardmarketConditions?: { key: string; count: number }[];
}

export interface ConditionFacetOption {
  key: string;
  label: string;
  count?: number;
}
