import { PRICING_RULE_FORM_DEFAULT_VALUES } from "@/lib/constants/business";
import type { PricingRuleTemplate } from "@/lib/interfaces/business";
import type { PricingRuleFormValues } from "@/schemas/pricing-rule-form.schema";
import type { PricingRule, PricingRuleMatch } from "@magic-vault/shared";

function hasMatchFilters(match: PricingRuleMatch): boolean {
  return (
    match.gameKeys.length > 0 ||
    match.setCodes.length > 0 ||
    match.rarities.length > 0 ||
    match.finish !== "any" ||
    match.conditions.length > 0 ||
    match.languages.length > 0 ||
    match.minBasePrice != null ||
    match.maxBasePrice != null ||
    match.minListingCount != null ||
    match.maxListingCount != null ||
    match.minTrendPercent != null ||
    match.maxTrendPercent != null
  );
}

export function pricingRuleToFormValues(rule: PricingRule): PricingRuleFormValues {
  const { match, price } = rule;
  const [startFrom, ...fallbackInputs] = price.inputs;
  const adjustment = price.adjustPercent !== 0 ? price.adjustPercent : price.adjustAmount;
  return {
    name: rule.name,
    isEnabled: rule.isEnabled,
    coversAllCards: !hasMatchFilters(match),
    gameKey: match.gameKeys[0] ?? "",
    setCodes: match.setCodes,
    rarities: match.rarities,
    finish: match.finish,
    conditions: match.conditions,
    languages: match.languages,
    minBasePrice: match.minBasePrice,
    maxBasePrice: match.maxBasePrice,
    minListingCount: match.minListingCount,
    maxListingCount: match.maxListingCount,
    trendDays: match.trendDays,
    minTrendPercent: match.minTrendPercent,
    maxTrendPercent: match.maxTrendPercent,
    startFrom: startFrom ?? PRICING_RULE_FORM_DEFAULT_VALUES.startFrom,
    fallbackInputs,
    adjustDirection: adjustment > 0 ? "raise" : adjustment < 0 ? "lower" : "none",
    adjustValue: adjustment === 0 ? null : Math.abs(adjustment),
    adjustUnit: price.adjustPercent === 0 && price.adjustAmount !== 0 ? "amount" : "percent",
    floorInput: price.floorInput,
    minPrice: price.minPrice,
    maxPrice: price.maxPrice,
    minMarginOverCostPercent: price.minMarginOverCostPercent,
    rounding: price.rounding,
  };
}

export function formValuesToPricingRule(id: string, values: PricingRuleFormValues): PricingRule {
  const filters = values.coversAllCards ? PRICING_RULE_FORM_DEFAULT_VALUES : values;
  const signedAdjustment =
    values.adjustDirection === "none" || values.adjustValue == null
      ? 0
      : values.adjustDirection === "lower"
        ? -values.adjustValue
        : values.adjustValue;
  return {
    id,
    name: values.name.trim(),
    isEnabled: values.isEnabled,
    match: {
      gameKeys: filters.gameKey ? [filters.gameKey] : [],
      setCodes: filters.setCodes,
      rarities: filters.rarities,
      finish: filters.finish,
      conditions: filters.conditions,
      languages: filters.languages,
      minBasePrice: filters.minBasePrice,
      maxBasePrice: filters.maxBasePrice,
      minListingCount: filters.minListingCount,
      maxListingCount: filters.maxListingCount,
      trendDays: filters.trendDays,
      minTrendPercent: filters.minTrendPercent,
      maxTrendPercent: filters.maxTrendPercent,
    },
    price: {
      inputs: [...new Set([values.startFrom, ...values.fallbackInputs])],
      adjustPercent: values.adjustUnit === "percent" ? signedAdjustment : 0,
      adjustAmount: values.adjustUnit === "amount" ? signedAdjustment : 0,
      floorInput: values.floorInput,
      minPrice: values.minPrice,
      maxPrice: values.maxPrice,
      minMarginOverCostPercent: values.minMarginOverCostPercent,
      rounding: values.rounding,
    },
  };
}

export function pricingRuleTemplateValues(
  template: PricingRuleTemplate,
  name: string,
): PricingRuleFormValues {
  return { ...PRICING_RULE_FORM_DEFAULT_VALUES, ...template.values, name };
}
