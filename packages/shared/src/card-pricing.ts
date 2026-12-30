import {
  DEFAULT_SELL_PRICE_CONFIG,
  PRICE_MARKUP_PERCENT_MAX,
  PRICE_MARKUP_PERCENT_MIN,
} from "./constants/business.constant";
import { PRICE_LABEL_ROUNDING_MODES } from "./constants/price-labels.constant";
import {
  EMPTY_PRICING_RULE_MATCH,
  FALLBACK_PRICING_RULE_ID,
  FALLBACK_PRICING_RULE_NAME,
} from "./constants/pricing-rules.constant";
import type { AutoRepriceRun, CardSellRule, SellPriceConfig } from "./interfaces/business.interface";
import type { PricingRule, PricingRuleMatch } from "./interfaces/pricing-rules.interface";
import { roundPriceUp } from "./price-labels";
import { toMarketplacePricing } from "./marketplace-pricing";
import { toPriceWarningSettings } from "./price-warnings";
import { PRICE_SOURCES } from "./constants/price-source.constant";
import type { PriceSource } from "./interfaces/price-source.interface";
import {
  isPricingRuleReadableBy,
  marketOnlyPricingCard,
  pricingRulePrice,
  toPricingRules,
  withPricingRuleMatchDefaults,
} from "./pricing-rules";
import { pricingRuleSchema } from "./schemas/pricing-rules.schema";

export const EMPTY_CARD_SELL_RULE: CardSellRule = {
  markupPercent: null,
  fixedPrice: null,
  fixedCurrency: null,
  rulePrice: null,
  ruleCurrency: null,
};

export function fallbackRuleSellPrice(
  marketPrice: number,
  fallbackRule: PricingRule,
  currency: string,
): number {
  return pricingRulePrice(fallbackRule, marketOnlyPricingCard(marketPrice), currency) ?? marketPrice;
}

export function cardSellPrice(
  marketPrice: number | null,
  rule: CardSellRule,
  config: SellPriceConfig,
  currency: string,
): number | null {
  if (rule.fixedPrice != null && rule.fixedCurrency === currency) return rule.fixedPrice;
  const hasMarketPrice = marketPrice != null && Number.isFinite(marketPrice);
  if (rule.markupPercent != null) {
    return hasMarketPrice
      ? roundPriceUp(marketPrice * (1 + rule.markupPercent / 100), config.fallbackRule.price.rounding)
      : null;
  }
  if (rule.rulePrice != null && rule.ruleCurrency === currency) return rule.rulePrice;
  return hasMarketPrice ? fallbackRuleSellPrice(marketPrice, config.fallbackRule, currency) : null;
}

function toIsoTimestampOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
}

export function toAutoRepriceRun(value: unknown): AutoRepriceRun | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const repricedAt = toIsoTimestampOrNull(input.repricedAt);
  const changedCount = input.changedCount;
  if (!repricedAt || typeof changedCount !== "number" || !Number.isInteger(changedCount) || changedCount < 0) {
    return null;
  }
  return { repricedAt, changedCount };
}

function asFallbackRule(rule: PricingRule): PricingRule {
  return {
    ...rule,
    id: FALLBACK_PRICING_RULE_ID,
    name: FALLBACK_PRICING_RULE_NAME,
    isEnabled: true,
    match: EMPTY_PRICING_RULE_MATCH,
  };
}

function legacyFallbackRule(input: Record<string, unknown>): PricingRule {
  const markup = Number(input.defaultMarkupPercent);
  const rounding = PRICE_LABEL_ROUNDING_MODES.find((mode) => mode === input.rounding);
  const fallback = DEFAULT_SELL_PRICE_CONFIG.fallbackRule;
  return {
    ...fallback,
    price: {
      ...fallback.price,
      adjustPercent: Number.isFinite(markup)
        ? Math.min(Math.max(markup, PRICE_MARKUP_PERCENT_MIN), PRICE_MARKUP_PERCENT_MAX)
        : fallback.price.adjustPercent,
      rounding: rounding ?? fallback.price.rounding,
    },
  };
}

export function toFallbackPricingRule(value: unknown, legacyInput: Record<string, unknown> = {}): PricingRule {
  const parsed = pricingRuleSchema.safeParse(
    value && typeof value === "object" ? { ...value, match: EMPTY_PRICING_RULE_MATCH } : value,
  );
  return parsed.success ? asFallbackRule(parsed.data) : legacyFallbackRule(legacyInput);
}

export function toSellPriceConfig(value: unknown): SellPriceConfig {
  const input = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    rules: toPricingRules(input.rules).filter((rule) => rule.id !== FALLBACK_PRICING_RULE_ID),
    fallbackRule: toFallbackPricingRule(input.fallbackRule, input),
    autoRepriceAfterPriceSync: input.autoRepriceAfterPriceSync === true,
    priceWarnings: toPriceWarningSettings(input.priceWarnings),
    marketplaces: toMarketplacePricing(input.marketplaces),
    rulesUpdatedAt: toIsoTimestampOrNull(input.rulesUpdatedAt),
    lastRepricedAt: toIsoTimestampOrNull(input.lastRepricedAt),
    lastAutoReprice: toAutoRepriceRun(input.lastAutoReprice),
  };
}

export function sellPricingRules(config: SellPriceConfig): PricingRule[] {
  return [...config.rules, config.fallbackRule];
}

function withStoredRuleMatchFields(rules: unknown, storedRules: PricingRule[]): unknown {
  if (!Array.isArray(rules)) return rules;
  const storedMatchById = new Map<unknown, PricingRuleMatch>(storedRules.map((rule) => [rule.id, rule.match]));
  return rules.map((rule) => withPricingRuleMatchDefaults(rule, storedMatchById.get(rule?.id)));
}

function withRulesTheClientCannotRead(
  rules: unknown,
  storedRules: PricingRule[],
  knownSources: readonly PriceSource[],
): unknown {
  if (!Array.isArray(rules)) return rules;
  const sentIds = new Set(rules.map((rule) => rule?.id));
  const merged = [...rules];
  storedRules.forEach((rule, storedIndex) => {
    if (sentIds.has(rule.id) || isPricingRuleReadableBy(rule, knownSources)) return;
    merged.splice(Math.min(storedIndex, merged.length), 0, rule);
  });
  return merged;
}

export function mergeSellPriceConfigUpdate(
  stored: SellPriceConfig,
  update: unknown,
  now: Date,
  knownSources: readonly PriceSource[] = PRICE_SOURCES,
): SellPriceConfig {
  const input = update && typeof update === "object" ? (update as Record<string, unknown>) : {};
  const keepsStoredFallbackRule =
    !("fallbackRule" in input) || !isPricingRuleReadableBy(stored.fallbackRule, knownSources);
  const next = toSellPriceConfig({
    rules:
      "rules" in input
        ? withRulesTheClientCannotRead(withStoredRuleMatchFields(input.rules, stored.rules), stored.rules, knownSources)
        : stored.rules,
    fallbackRule: keepsStoredFallbackRule ? stored.fallbackRule : input.fallbackRule,
    autoRepriceAfterPriceSync:
      "autoRepriceAfterPriceSync" in input
        ? input.autoRepriceAfterPriceSync
        : stored.autoRepriceAfterPriceSync,
    priceWarnings:
      "priceWarnings" in input
        ? toPriceWarningSettings(input.priceWarnings, stored.priceWarnings.holdsLargeChanges)
        : stored.priceWarnings,
    marketplaces: toMarketplacePricing(input.marketplaces, stored.marketplaces),
    rulesUpdatedAt: stored.rulesUpdatedAt,
    lastRepricedAt: stored.lastRepricedAt,
    lastAutoReprice: stored.lastAutoReprice,
  });
  const rulesChanged =
    JSON.stringify(sellPricingRules(next)) !== JSON.stringify(sellPricingRules(stored));
  return rulesChanged ? { ...next, rulesUpdatedAt: now.toISOString() } : next;
}
