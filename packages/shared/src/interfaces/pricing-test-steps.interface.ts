import type { PricingRuleDescriptionContext } from "./pricing-rules.interface";

export interface PricingTestStep {
  key: "nearMint" | "condition" | "input" | "adjusted" | "limit" | "rounded";
  label: string;
  price: number | null;
}

export type PricingTestStepContext = Pick<PricingRuleDescriptionContext, "translate" | "formatPrice">;
