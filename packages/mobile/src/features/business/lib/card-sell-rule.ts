import {
  FALLBACK_PRICING_RULE_ID,
  type CardPricing,
  type SellPriceFormValues,
  type SellPriceMode,
} from "@magic-vault/shared";
import type { TFunction } from "i18next";
import { formatMediumDate } from "@/lib/dates";

export function cardSellRuleMode(pricing: CardPricing): SellPriceMode {
  if (pricing.sellRule.fixedPrice != null && pricing.sellRule.fixedCurrency === pricing.currency) return "fixed";
  return pricing.sellRule.markupPercent != null ? "markup" : "default";
}

export function signedPercentText(percent: number): string {
  return percent > 0 ? `+${percent}` : String(percent);
}

export function cardSellRuleLabel(pricing: CardPricing, t: TFunction): string {
  const mode = cardSellRuleMode(pricing);
  if (mode === "fixed") return t("cardDetail.pricing.rules.fixed");
  if (mode === "markup") {
    return t("cardDetail.pricing.rules.markup", { percent: signedPercentText(pricing.sellRule.markupPercent ?? 0) });
  }
  if (pricing.pricingRuleId === FALLBACK_PRICING_RULE_ID) return t("cardDetail.pricing.rules.everythingElse");
  return t("cardDetail.pricing.rules.pricingRule", {
    name: pricing.pricingRuleName ?? t("business.reprice.deletedRule"),
    date: pricing.rulePricedAt ? formatMediumDate(pricing.rulePricedAt) : "",
  });
}

export function sellPriceFormValuesOf(pricing: CardPricing): SellPriceFormValues {
  return cardSellRuleMode(pricing) === "fixed"
    ? { mode: "fixed", fixedPrice: pricing.sellRule.fixedPrice ?? 0 }
    : { mode: "default", fixedPrice: pricing.sellPrice ?? 0 };
}
