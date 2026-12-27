import {
  PRICING_RULE_FALLBACK_SLOTS,
  PRICING_RULE_FORM_DEFAULT_VALUES,
} from "./constants/pricing-rule-form.constant";
import { FALLBACK_PRICING_RULE_ID } from "./constants/pricing-rules.constant";
import type { SellPriceConfig } from "./interfaces/business.interface";
import type { PricingPipelineExample } from "./interfaces/pricing-pipeline.interface";
import type { PricingRuleTemplate, SellPriceDirection } from "./interfaces/pricing-rule-form.interface";
import type { PricingInput, PricingRule, PricingRuleMatch } from "./interfaces/pricing-rules.interface";
import type { PricingRuleFormValues } from "./schemas/pricing-rule-form.schema";

function hasMatchFilters(match: PricingRuleMatch): boolean {
  return (
    match.gameKeys.length > 0 ||
    match.collectionGuids.length > 0 ||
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
    collectionGuids: match.collectionGuids,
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
      collectionGuids: filters.collectionGuids,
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

export function pricingRuleFallbacksWith(
  fallbacks: readonly PricingInput[],
  slot: number,
  value: PricingInput | null,
): PricingInput[] {
  const slots = Array.from(
    { length: PRICING_RULE_FALLBACK_SLOTS },
    (_, index): PricingInput | null => fallbacks[index] ?? null,
  );
  slots[slot] = value;
  return slots.filter((input): input is PricingInput => input != null);
}

export function sellRulesWith(
  sell: Pick<SellPriceConfig, "rules" | "fallbackRule">,
  rule: PricingRule,
): Pick<SellPriceConfig, "rules" | "fallbackRule"> {
  if (rule.id === FALLBACK_PRICING_RULE_ID) return { rules: sell.rules, fallbackRule: rule };
  const isSaved = sell.rules.some((entry) => entry.id === rule.id);
  return {
    rules: isSaved ? sell.rules.map((entry) => (entry.id === rule.id ? rule : entry)) : [...sell.rules, rule],
    fallbackRule: sell.fallbackRule,
  };
}

export function sellPriceDirection(
  example: Pick<PricingPipelineExample, "sellPrice" | "currentSellPrice">,
  changesCurrency = false,
): SellPriceDirection {
  const { sellPrice, currentSellPrice } = example;
  if (sellPrice == null || currentSellPrice == null) {
    return sellPrice === currentSellPrice ? "same" : "new";
  }
  if (changesCurrency) return "new";
  const centsDelta = Math.round(sellPrice * 100) - Math.round(currentSellPrice * 100);
  if (centsDelta === 0) return "same";
  return centsDelta > 0 ? "up" : "down";
}

export function buyShareOfMarketPercent(
  example: Pick<PricingPipelineExample, "buyPrice" | "marketPrice">,
): number | null {
  const { buyPrice, marketPrice } = example;
  if (buyPrice <= 0 || marketPrice == null || marketPrice <= 0) return null;
  return Math.round((buyPrice / marketPrice) * 100);
}

export function movedRule(rules: readonly PricingRule[], ruleId: string, offset: -1 | 1): PricingRule[] {
  const from = rules.findIndex((rule) => rule.id === ruleId);
  const to = from + offset;
  const next = [...rules];
  if (from < 0 || to < 0 || to >= rules.length) return next;
  const [rule] = next.splice(from, 1);
  next.splice(to, 0, rule);
  return next;
}
