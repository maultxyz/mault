import { LANGUAGE_LABELS } from "./constants/card-language.constant";
import {
  EMPTY_PRICING_RULE_MATCH,
  FALLBACK_PRICING_RULE_ID,
  PRICE_SOURCE_BY_PRICING_INPUT,
  PRICING_INPUT_CURRENCIES,
  PRICING_INPUTS,
  PRICING_RULES_MAX,
} from "./constants/pricing-rules.constant";
import type {
  PricedCollection,
  PricedCollectionOption,
  PricingInput,
  PricingRule,
  PricingRuleDescription,
  PricingRuleDescriptionContext,
  PricingRuleLimit,
  PricingRuleMatch,
  PricingRulePriceSteps,
  PricingRuleResult,
  RepriceCardInputs,
} from "./interfaces/pricing-rules.interface";
import { roundPriceUp } from "./price-labels";
import { isPriceSourceReleased } from "./price-source";
import type { FeatureFlagKey } from "./interfaces/feature-flags.interface";
import type { PriceSource } from "./interfaces/price-source.interface";
import { pricingRuleSchema } from "./schemas/pricing-rules.schema";

export function pricingInputCurrency(input: PricingInput, orgCurrency: string): string {
  return PRICING_INPUT_CURRENCIES[input] ?? orgCurrency;
}

export function pricingInputsForCurrency(
  currency: string,
  isFeatureEnabled: (key: FeatureFlagKey) => boolean = () => true,
): PricingInput[] {
  return PRICING_INPUTS.filter(
    (input) =>
      pricingInputCurrency(input, currency) === currency &&
      (input === "orgMarket" || isPriceSourceReleased(PRICE_SOURCE_BY_PRICING_INPUT[input], isFeatureEnabled)),
  );
}

export function pricingRulePriceSources(rule: PricingRule): PriceSource[] {
  const inputs = [...rule.price.inputs, ...(rule.price.floorInput ? [rule.price.floorInput] : [])];
  return [
    ...new Set(inputs.flatMap((input) => (input === "orgMarket" ? [] : [PRICE_SOURCE_BY_PRICING_INPUT[input]]))),
  ];
}

export function isPricingRuleReadableBy(rule: PricingRule, knownSources: readonly PriceSource[]): boolean {
  return pricingRulePriceSources(rule).every((source) => knownSources.includes(source));
}

export function toPricingRules(value: unknown): PricingRule[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, PRICING_RULES_MAX).flatMap((entry) => {
    const parsed = pricingRuleSchema.safeParse(withPricingRuleMatchDefaults(entry));
    return parsed.success ? [parsed.data] : [];
  });
}

export function withPricingRuleMatchDefaults(
  rule: unknown,
  storedMatch: PricingRuleMatch = EMPTY_PRICING_RULE_MATCH,
): unknown {
  if (!rule || typeof rule !== "object") return rule;
  const { match } = rule as { match?: unknown };
  if (!match || typeof match !== "object") return rule;
  const { languages, collectionGuids } = storedMatch;
  return { ...rule, match: { languages, collectionGuids, ...match } };
}

export function pricedCollectionOptions(
  collections: readonly PricedCollection[],
  gameKey: string,
  selectedGuids: readonly string[],
): PricedCollectionOption[] {
  const known = new Set(collections.map((collection) => collection.guid));
  return [
    ...collections
      .filter(
        ({ guid, game, isPrivate }) =>
          selectedGuids.includes(guid) || (!isPrivate && game != null && (!gameKey || game.key === gameKey)),
      )
      .map(({ guid, name }) => ({ guid, name })),
    ...selectedGuids.filter((guid) => !known.has(guid)).map((guid) => ({ guid, name: null })),
  ];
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
  if (!includesIgnoringCase(match.collectionGuids, card.collectionGuid)) return false;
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

export function pricingRulePriceSteps(
  rule: PricingRule,
  card: RepriceCardInputs,
  currency: string,
): PricingRulePriceSteps | null {
  const { price } = rule;
  const input = price.inputs.find((candidate) => inputValue(candidate, card, currency) != null);
  const startPrice = input ? inputValue(input, card, currency) : null;
  if (!input || startPrice == null) return null;
  const adjustedPrice = startPrice * (1 + price.adjustPercent / 100) + price.adjustAmount;
  let limitedPrice = adjustedPrice;
  let limit: PricingRuleLimit | null = null;
  const floor = price.floorInput ? inputValue(price.floorInput, card, currency) : null;
  if (floor != null && floor > limitedPrice) {
    limitedPrice = floor;
    limit = "floorInput";
  }
  if (price.minPrice != null && price.minPrice > limitedPrice) {
    limitedPrice = price.minPrice;
    limit = "minPrice";
  }
  if (price.maxPrice != null && price.maxPrice < limitedPrice) {
    limitedPrice = price.maxPrice;
    limit = "maxPrice";
  }
  const costFloor =
    price.minMarginOverCostPercent != null && card.cost != null && card.cost > 0
      ? card.cost * (1 + price.minMarginOverCostPercent / 100)
      : 0;
  if (costFloor > limitedPrice) {
    limitedPrice = costFloor;
    limit = "cost";
  }
  const rounded = roundPriceUp(limitedPrice, price.rounding);
  const highestPrice =
    price.maxPrice == null ? rounded : Math.max(price.maxPrice, roundPriceUp(costFloor, "none"));
  const finalPrice = Math.min(rounded, highestPrice);
  return finalPrice > 0 ? { input, startPrice, adjustedPrice, limit, limitedPrice, finalPrice } : null;
}

export function pricingRulePrice(
  rule: PricingRule,
  card: RepriceCardInputs,
  currency: string,
): number | null {
  return pricingRulePriceSteps(rule, card, currency)?.finalPrice ?? null;
}

export function evaluatePricingRules(
  card: RepriceCardInputs,
  rules: PricingRule[],
  currency: string,
): PricingRuleResult | null {
  for (const rule of rules) {
    if (!rule.isEnabled || !pricingRuleMatches(rule.match, card)) continue;
    const steps = pricingRulePriceSteps(rule, card, currency);
    if (steps) return { price: steps.finalPrice, ruleId: rule.id, limit: steps.limit };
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
    withLabel(context, "summary.collections", listOrNull(match.collectionGuids.map(context.collectionName))),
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
    collectionGuid: null,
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
