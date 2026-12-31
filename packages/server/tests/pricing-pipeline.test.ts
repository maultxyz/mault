import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_BUYLIST_CONFIG,
  DEFAULT_CONDITION_MULTIPLIERS,
  DEFAULT_SELL_PRICE_CONFIG,
  FALLBACK_PRICING_RULE_ID,
  marketOnlyPricingCard,
  pricingPipelineRequestSchema,
  pricingRulePriceSteps,
  type OrgPricing,
  type PricingTestCard,
  type SellPriceConfig,
} from "@magic-vault/shared";
import type { RepriceCardRow } from "../src/lib/interfaces/reprice";
import { distinctPricingTestCards, pricingPipelineExample } from "../src/lib/pricing-pipeline";
import { repriceInputsFromRow } from "../src/lib/reprice";

const RULE_A = "11111111-1111-4111-8111-111111111111";
const CARD: PricingTestCard = {
  scanId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  collectionGuid: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  cardName: "Lightning Bolt",
  setCode: "m11",
  collectorNumber: "149",
  imageUrl: null,
  isFoil: false,
  condition: "LP",
};
const PRICING: OrgPricing = { source: "tcgplayer", conditionMultipliers: DEFAULT_CONDITION_MULTIPLIERS };

function cardRow(overrides: Partial<RepriceCardRow>): RepriceCardRow {
  return {
    id: 1,
    guid: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    game_key: "mtg",
    card_name: "Lightning Bolt",
    card_set: "m11",
    card_rarity: "common",
    card_collector_number: "149",
    is_foil: false,
    condition: "LP",
    sell_markup_percent: null,
    sell_price_fixed: null,
    sell_price_currency: null,
    rule_sell_price: null,
    rule_sell_currency: null,
    rule_sell_rule_id: null,
    rule_priced_at: null,
    acquisition_cost: null,
    acquisition_currency: null,
    org_market: "9",
    current_source_price: "10",
    source_price_7_days_ago: null,
    source_price_30_days_ago: null,
    tcg_price: "10",
    tcg_price_foil: null,
    details: null,
    ...overrides,
  };
}

function configWithRule(isEnabled: boolean): SellPriceConfig {
  return {
    ...DEFAULT_SELL_PRICE_CONFIG,
    rules: [
      {
        ...DEFAULT_SELL_PRICE_CONFIG.fallbackRule,
        id: RULE_A,
        name: "Ten percent over",
        isEnabled,
        price: {
          ...DEFAULT_SELL_PRICE_CONFIG.fallbackRule.price,
          inputs: ["orgMarket"],
          adjustPercent: 10,
          adjustAmount: 0,
          minPrice: null,
          maxPrice: null,
          rounding: "none",
        },
      },
    ],
  };
}

test("test cards list each printing, finish and condition once", () => {
  const cards = [
    CARD,
    { ...CARD, scanId: "second-copy" },
    { ...CARD, scanId: "foil", isFoil: true },
    { ...CARD, scanId: "played", condition: "MP" as const },
  ];
  assert.deepEqual(distinctPricingTestCards(cards, 6).map((card) => card.scanId), [CARD.scanId, "foil", "played"]);
  assert.equal(distinctPricingTestCards(cards, 2).length, 2);
});

test("the price steps name the limit that decided the price", () => {
  const rule = configWithRule(true).rules[0]!;
  const card = marketOnlyPricingCard(10);
  const stepsFor = (price: Partial<typeof rule.price>, cost: number | null = null) =>
    pricingRulePriceSteps({ ...rule, price: { ...rule.price, ...price } }, { ...card, cost }, "USD");
  assert.deepEqual(stepsFor({ rounding: "quarter" }), {
    input: "orgMarket",
    startPrice: 10,
    adjustedPrice: 11,
    limit: null,
    limitedPrice: 11,
    finalPrice: 11,
  });
  assert.equal(stepsFor({ minPrice: 12 })?.limit, "minPrice");
  assert.equal(stepsFor({ maxPrice: 9 })?.limit, "maxPrice");
  assert.equal(stepsFor({ maxPrice: 9, minMarginOverCostPercent: 0 }, 20)?.limit, "cost");
  assert.equal(stepsFor({ inputs: ["tcgLow"] }), null);
});

test("an example shows each step a card's price goes through", () => {
  const example = pricingPipelineExample(
    cardRow({ rule_sell_price: 9.5, rule_sell_currency: "USD", rule_sell_rule_id: RULE_A }),
    CARD,
    { pricing: PRICING, config: configWithRule(true) },
    DEFAULT_BUYLIST_CONFIG,
    9.5,
  );
  assert.equal(example.condition, "LP");
  assert.equal(example.conditionPercent, DEFAULT_CONDITION_MULTIPLIERS.LP);
  assert.equal(example.nearMintPrice, 10);
  assert.equal(example.marketPrice, 9);
  assert.equal(example.ruleId, RULE_A);
  assert.equal(example.sellPrice, 9.9);
  assert.equal(example.steps?.startPrice, 9);
  assert.equal(example.steps?.finalPrice, 9.9);
  assert.equal(example.currentSellPrice, 9.5);
  assert.equal(example.buyPrice, 5.4);
});

test("an example says when a played card uses the real price for its condition", () => {
  const example = pricingPipelineExample(
    cardRow({ org_market: 7, tcg_price: 10, details: { priceByCondition: { LP: 7 } } }),
    CARD,
    { pricing: PRICING, config: configWithRule(true) },
    DEFAULT_BUYLIST_CONFIG,
    null,
  );
  assert.equal(example.usesConditionMarketPrice, true);
  assert.equal(example.nearMintPrice, 10);
  assert.equal(example.marketPrice, 7);
});

test("switching a rule off in the draft moves the example to the next rule", () => {
  const example = pricingPipelineExample(
    cardRow({}),
    CARD,
    { pricing: PRICING, config: configWithRule(false) },
    DEFAULT_BUYLIST_CONFIG,
    null,
  );
  assert.equal(example.ruleId, FALLBACK_PRICING_RULE_ID);
});

test("a card with its own fixed price keeps it and names no rule", () => {
  const example = pricingPipelineExample(
    cardRow({ sell_price_fixed: 25, sell_price_currency: "USD" }),
    CARD,
    { pricing: PRICING, config: configWithRule(true) },
    DEFAULT_BUYLIST_CONFIG,
    25,
  );
  assert.equal(example.hasFixedPrice, true);
  assert.equal(example.ruleId, null);
  assert.equal(example.sellPrice, 25);
});

test("the request needs complete settings", () => {
  const request = {
    priceSource: "tcgplayer",
    conditionMultipliers: DEFAULT_CONDITION_MULTIPLIERS,
    sell: { rules: [], fallbackRule: DEFAULT_SELL_PRICE_CONFIG.fallbackRule },
    buylist: DEFAULT_BUYLIST_CONFIG,
    scanId: null,
    countsInventory: false,
  };
  assert.equal(pricingPipelineRequestSchema.safeParse(request).success, true);
  assert.equal(
    pricingPipelineRequestSchema.safeParse({
      ...request,
      conditionMultipliers: { ...DEFAULT_CONDITION_MULTIPLIERS, LP: null },
    }).success,
    false,
  );
  assert.equal(pricingPipelineRequestSchema.safeParse({ ...request, priceSource: "ebay" }).success, false);
});

test("market rule inputs of every source follow the exact card, finish and stamp, scaled by condition", () => {
  const row = cardRow({
    source_prices: { priceManapool: 20, priceManapoolFoil: 30, priceCardKingdom: 18, priceCardKingdomFoil: null },
    details: { stampPrices: { Spirit: { priceManapool: 50 } } },
  });
  const nearMint = { ...PRICING, conditionMultipliers: { ...PRICING.conditionMultipliers, LP: 50 } };
  const regular = repriceInputsFromRow({ ...row, condition: "NM" }, nearMint, "USD").prices;
  assert.equal(regular.manapoolMarket, 20);
  assert.equal(regular.ckRetail, 18);
  assert.equal(repriceInputsFromRow(row, nearMint, "USD").prices.manapoolMarket, 10);
  const foil = repriceInputsFromRow({ ...row, condition: "NM", is_foil: true }, nearMint, "USD").prices;
  assert.equal(foil.manapoolMarket, 30);
  assert.equal(foil.ckRetail, null);
  const stamped = repriceInputsFromRow({ ...row, condition: "NM", stamp: "Spirit" }, nearMint, "USD").prices;
  assert.equal(stamped.manapoolMarket, 50);
  assert.equal(stamped.ckRetail, null);
  const otherLanguage = repriceInputsFromRow({ ...row, condition: "NM", is_in_priced_language: false }, nearMint, "USD").prices;
  assert.equal(otherLanguage.manapoolMarket, null);
});
