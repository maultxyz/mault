import type { CardSellRule, SellPriceMode } from "@magic-vault/shared";

export function sellRuleKindOf(rule: CardSellRule, currency: string): SellPriceMode {
  if (rule.fixedPrice != null && rule.fixedCurrency === currency) return "fixed";
  if (rule.markupPercent != null) return "markup";
  return "default";
}

export function formatSignedPercent(percent: number): string {
  return `${percent > 0 ? "+" : ""}${percent}%`;
}
