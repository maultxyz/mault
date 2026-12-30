import type { ConditionScale } from "@magic-vault/shared";
import type { ReactNode } from "react";

export interface ConditionScaleProviderProps {
  value: ConditionScale;
  children: ReactNode;
}

export interface OrgConditionScaleProviderProps {
  children: ReactNode;
}

export interface ConditionScaleQueryParams {
  conditionScale?: "cardmarket";
}
