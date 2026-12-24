import type { PricingRuleDescription } from "@magic-vault/shared";

export function pricingRuleSummaryText(description: PricingRuleDescription): string {
  return [description.cards.join(" · "), [...description.price, ...description.limits].join(" · ")].join("\n");
}
