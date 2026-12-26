import type {
  BillingInterval,
  PaidPlanPrices,
  PlanConfig,
  PlanFeatureOrLimitKey,
  PlanIntervalPrices,
  PlanKey,
  PlanSettings,
  PublicPlanKey,
} from "@magic-vault/shared";

export interface PublicPricing {
  planPrices: PaidPlanPrices | null;
  plans: PlanConfig;
  maxConnectedSorters: number;
  unreleasedPlanKeys: PlanFeatureOrLimitKey[];
  unreleasedComparisonRows?: string[];
}

export type PublicPricingState =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "loaded"; pricing: PublicPricing };

export interface PricingPlansProps {
  pricing: PublicPricing;
  interval: BillingInterval;
  onIntervalChange: (interval: BillingInterval) => void;
  linksToComparison?: boolean;
}

export interface PlanBulletsProps {
  settings: PlanSettings;
  maxConnectedSorters: number;
  unreleasedPlanKeys: readonly PlanFeatureOrLimitKey[];
  emphasized?: boolean;
  linksToComparison?: boolean;
}

export interface PricingPlanCardProps {
  plan: PlanKey;
  settings: PlanSettings;
  maxConnectedSorters: number;
  prices: PlanIntervalPrices | null;
  interval: BillingInterval;
  emphasized: boolean;
  linksToComparison?: boolean;
  unreleasedPlanKeys: readonly PlanFeatureOrLimitKey[];
}

export interface PricingPlansView {
  visiblePlans: PublicPlanKey[];
  highlightedPlan: PlanKey;
  hasYearlyPrices: boolean;
}

export type PlanComparisonValue = boolean | number | "unlimited";

export interface PlanComparisonRowValues {
  key: string;
  values: PlanComparisonValue[];
  isDifferent: boolean;
}

export interface PlanComparisonGroupValues {
  key: string;
  rows: PlanComparisonRowValues[];
}

export interface PricingComparisonProps {
  pricing: PublicPricing;
  interval: BillingInterval;
}

export interface PlanComparisonCellProps {
  value: PlanComparisonValue;
}
