import type { PRICING_RULE_TEMPLATE_KEYS } from "../constants/pricing-rule-form.constant";
import type { PricingRuleFormValues } from "../schemas/pricing-rule-form.schema";

export type PricingRuleTemplateKey = (typeof PRICING_RULE_TEMPLATE_KEYS)[number];

export interface PricingRuleTemplate {
  key: PricingRuleTemplateKey;
  values: Partial<PricingRuleFormValues>;
}

export type SellPriceDirection = "same" | "up" | "down" | "new";
