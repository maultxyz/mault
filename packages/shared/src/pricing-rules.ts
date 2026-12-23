import { LANGUAGE_LABELS } from "./constants/card-language.constant";
import {
  FALLBACK_PRICING_RULE_ID,
  PRICING_INPUT_CURRENCIES,
  PRICING_INPUTS,
  PRICING_RULES_MAX,
} from "./constants/pricing-rules.constant";
import type {
  PricingInput,
  PricingRule,
  PricingRuleDescription,
  PricingRuleDescriptionContext,
  PricingRuleMatch,
  PricingRuleResult,
  RepriceCardInputs,
} from "./interfaces/pricing-rules.interface";
import { roundPriceUp } from "./price-labels";
import { pricingRuleSchema } from "./schemas/pricing-rules.schema";

export function pricingInputCurrency(input: PricingInput, orgCurrency: string): string {
  return PRICING_INPUT_CURRENCIES[input] ?? orgCurrency;
}

export function pricingInputsForCurrency(currency: string): PricingInput[] {
  return PRICING_INPUTS.filter((input) => pricingInputCurrency(input, currency) === currency);
}

export function toPricingRules(value: unknown): PricingRule[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, PRICING_RULES_MAX).flatMap((entry) => {
    const parsed = pricingRuleSchema.safeParse(withPricingRuleMatchDefaults(entry));
    return parsed.success ? [parsed.data] : [];
  });
}

export function withPricingRuleMatchDefaults(rule: unknown): unknown {
  if (!rule || typeof rule !== "object") return rule;
  const { match } = rule as { match?: unknown };
  if (!match || typeof match !== "object" || "languages" in match) return rule;
  return { ...rule, match: { ...match, languages: [] } };
}

function usablePrice(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) && value > 0 ? value : null;
}

function inputValue(
  input: PricingInput,
  card: RepriceCardInputs,
  currency: string,
): number | null {
  if (pricingInputCurrency(input, currency) !== currency) return null;
  return usablePrice(card.prices[input]);
}

function roundedToCents(value: number | null): number | null {
  return value == null ? null : roundPriceUp(value, "none");
}

function includesIgnoringCase(values: string[], value: string | null): boolean {
  if (values.length === 0) return true;
  if (value == null) return false;
  const normalized = value.trim().toLowerCase();
  return values.some((entry) => entry.trim().toLowerCase() === normalized);
}

function isWithin(value: number | null, min: number | null, max: number | null): boolean {
  if (min == null && max == null) return true;
  if (value == null) return false;
  return (min == null || value >= min) && (max == null || value <= max);
}

export function pricingRuleMatches(match: PricingRuleMatch, card: RepriceCardInputs): boolean {
  if (match.gameKeys.length > 0 && !match.gameKeys.includes(card.gameKey)) return false;
  if (!includesIgnoringCase(match.setCodes, card.setCode)) return false;
  if (!includesIgnoringCase(match.rarities, card.rarity)) return false;
  if (match.finish === "foil" && !card.isFoil) return false;
  if (match.finish === "nonfoil" && card.isFoil) return false;
  if (match.conditions.length > 0 && !match.conditions.includes(card.condition ?? "NM")) return false;
  if (!includesIgnoringCase(match.languages, card.language)) return false;
  if (!isWithin(roundedToCents(usablePrice(card.prices.orgMarket)), match.minBasePrice, match.maxBasePrice)) return false;
  if (!isWithin(card.listingCount, match.minListingCount, match.maxListingCount)) return false;
  return isWithin(card.trendPercent[match.trendDays], match.minTrendPercent, match.maxTrendPercent);
}

export function pricingRulePrice(
  rule: PricingRule,
  card: RepriceCardInputs,
  currency: string,
): number | null {
  const { price } = rule;
  const base = price.inputs
    .map((input) => inputValue(input, card, currency))
    .find((value) => value != null);
  if (base == null) return null;
  let result = base * (1 + price.adjustPercent / 100) + price.adjustAmount;
  const floor = price.floorInput ? inputValue(price.floorInput, card, currency) : null;
  if (floor != null) result = Math.max(result, floor);
  if (price.minPrice != null) result = Math.max(result, price.minPrice);
  if (price.maxPrice != null) result = Math.min(result, price.maxPrice);
  const costFloor =
    price.minMarginOverCostPercent != null && card.cost != null && card.cost > 0
      ? card.cost * (1 + price.minMarginOverCostPercent / 100)
      : 0;
  const rounded = roundPriceUp(Math.max(result, costFloor), price.rounding);
  const highestPrice =
    price.maxPrice == null ? rounded : Math.max(price.maxPrice, roundPriceUp(costFloor, "none"));
  const capped = Math.min(rounded, highestPrice);
  return capped > 0 ? capped : null;
}

export function evaluatePricingRules(
  card: RepriceCardInputs,
  rules: PricingRule[],
  currency: string,
): PricingRuleResult | null {
  for (const rule of rules) {
    if (!rule.isEnabled || !pricingRuleMatches(rule.match, card)) continue;
    const price = pricingRulePrice(rule, card, currency);
    if (price != null) return { price, ruleId: rule.id };
  }
  return null;
}

export function hasRulesChangedSinceReprice(
  rulesUpdatedAt: string | null,
  lastRepricedAt: string | null,
): boolean {
  if (!rulesUpdatedAt) return false;
  return !lastRepricedAt || Date.parse(rulesUpdatedAt) > Date.parse(lastRepricedAt);
}

function describeRange(
  context: PricingRuleDescriptionContext,
  min: number | null,
  max: number | null,
  format: (value: number) => string,
): string | null {
  if (min != null && max != null) {
    return context.translate("summary.rangeBetween", { min: format(min), max: format(max) });
  }
  if (min != null) return context.translate("summary.rangeAtLeast", { min: format(min) });
  if (max != null) return context.translate("summary.rangeAtMost", { max: format(max) });
  return null;
}

function withLabel(
  context: PricingRuleDescriptionContext,
  key: string,
  value: string | null,
): string | null {
  return value == null ? null : context.translate(key, { value });
}

export function describePricingRule(
  rule: PricingRule,
  context: PricingRuleDescriptionContext,
): PricingRuleDescription {
  const { match, price } = rule;
  const { translate, formatPrice } = context;
  const percent = (value: number) => `${value}%`;
  const listOrNull = (values: string[]) => (values.length > 0 ? values.join(", ") : null);
  const cards = [
    withLabel(context, "summary.game", listOrNull(match.gameKeys.map(context.gameName))),
    withLabel(context, "summary.sets", listOrNull(match.setCodes.map((code) => code.toUpperCase()))),
    withLabel(context, "summary.rarities", listOrNull(match.rarities)),
    match.finish === "any" ? null : translate(`summary.finish.${match.finish}`),
    withLabel(context, "summary.conditions", listOrNull(match.conditions)),
    withLabel(
      context,
      "summary.languages",
      listOrNull(match.languages.map((language) => LANGUAGE_LABELS[language] ?? language)),
    ),
    withLabel(context, "summary.value", describeRange(context, match.minBasePrice, match.maxBasePrice, formatPrice)),
    withLabel(
      context,
      "summary.listings",
      describeRange(context, match.minListingCount, match.maxListingCount, String),
    ),
    withLabel(
      context,
      `summary.trend.${match.trendDays}`,
      describeRange(context, match.minTrendPercent, match.maxTrendPercent, percent),
    ),
  ].filter((entry): entry is string => entry != null);
  const [first, ...fallbacks] = price.inputs;
  const adjustment =
    price.adjustPercent !== 0
      ? { amount: percent(Math.abs(price.adjustPercent)), isRaise: price.adjustPercent > 0 }
      : price.adjustAmount !== 0
        ? { amount: formatPrice(Math.abs(price.adjustAmount)), isRaise: price.adjustAmount > 0 }
        : null;
  const priceLines = [
    first ? translate("summary.startsFrom", { input: translate(`inputs.${first}`) }) : null,
    fallbacks.length > 0
      ? translate("summary.fallbacks", {
          inputs: fallbacks.map((input) => translate(`inputs.${input}`)).join(", "),
        })
      : null,
    adjustment
      ? translate(adjustment.isRaise ? "summary.raise" : "summary.lower", { amount: adjustment.amount })
      : null,
  ].filter((entry): entry is string => entry != null);
  const limits = [
    price.floorInput ? translate("summary.floorInput", { input: translate(`inputs.${price.floorInput}`) }) : null,
    price.minPrice != null ? translate("summary.minPrice", { price: formatPrice(price.minPrice) }) : null,
    price.maxPrice != null ? translate("summary.maxPrice", { price: formatPrice(price.maxPrice) }) : null,
    price.minMarginOverCostPercent === 0
      ? translate("summary.costFloor")
      : price.minMarginOverCostPercent != null
      ? translate("summary.margin", { percent: percent(price.minMarginOverCostPercent) })
      : null,
    price.rounding === "none" ? null : translate(`rounding.${price.rounding}`),
  ].filter((entry): entry is string => entry != null);
  return {
    cards:
      rule.id === FALLBACK_PRICING_RULE_ID
        ? [translate("summary.everythingElse")]
        : cards.length > 0
          ? cards
          : [translate("summary.allCards")],
    price: priceLines,
    limits,
  };
}

function pricingCardWithPrices(prices: RepriceCardInputs["prices"]): RepriceCardInputs {
  return {
    gameKey: "",
    setCode: null,
    rarity: null,
    isFoil: false,
    condition: null,
    language: null,
    prices,
    listingCount: null,
    trendPercent: { 7: null, 30: null },
    cost: null,
  };
}

export function marketOnlyPricingCard(marketPrice: number): RepriceCardInputs {
  const prices = Object.fromEntries(PRICING_INPUTS.map((input) => [input, null]));
  return pricingCardWithPrices({ ...(prices as RepriceCardInputs["prices"]), orgMarket: marketPrice });
}

export function pricingRuleExamplePrice(
  rule: PricingRule,
  marketPrice: number,
  currency: string,
): number | null {
  const prices = Object.fromEntries(PRICING_INPUTS.map((input) => [input, marketPrice]));
  return pricingRulePrice(rule, pricingCardWithPrices(prices as RepriceCardInputs["prices"]), currency);
}
