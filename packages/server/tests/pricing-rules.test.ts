import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardSellPrice,
  DEFAULT_CONDITION_MULTIPLIERS,
  DEFAULT_SELL_PRICE_CONFIG,
  describePricingRule,
  EMPTY_CARD_SELL_RULE,
  FALLBACK_PRICING_RULE_ID,
  sellPricingRules,
  evaluatePricingRules,
  formValuesToPricingRule,
  mergeSellPriceConfigUpdate,
  pricedCollectionOptions,
  pricingInputsForCurrency,
  pricingRuleToFormValues,
  toAutoRepriceRun,
  toSellPriceConfig,
  type Game,
  type PricingRule,
  type RepriceCardInputs,
  type SellPriceConfig,
} from "@magic-vault/shared";
import { pricingRuleTrendDays, repriceInputsFromRow } from "../src/lib/reprice";
import type { RepriceCardRow } from "../src/lib/interfaces/reprice";

const RULE_A = "11111111-1111-4111-8111-111111111111";
const RULE_B = "22222222-2222-4222-8222-222222222222";
const COLLECTION_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const COLLECTION_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function rule(overrides: {
  id?: string;
  isEnabled?: boolean;
  match?: Partial<PricingRule["match"]>;
  price?: Partial<PricingRule["price"]>;
}): PricingRule {
  return {
    id: overrides.id ?? RULE_A,
    name: "Rule",
    isEnabled: overrides.isEnabled ?? true,
    match: {
      gameKeys: [],
      collectionGuids: [],
      setCodes: [],
      rarities: [],
      finish: "any",
      conditions: [],
      languages: [],
      minBasePrice: null,
      maxBasePrice: null,
      minListingCount: null,
      maxListingCount: null,
      trendDays: 7,
      minTrendPercent: null,
      maxTrendPercent: null,
      ...overrides.match,
    },
    price: {
      inputs: ["tcgLow"],
      adjustPercent: 0,
      adjustAmount: 0,
      floorInput: null,
      minPrice: null,
      maxPrice: null,
      minMarginOverCostPercent: null,
      rounding: "none",
      ...overrides.price,
    },
  };
}

function card(overrides: Partial<RepriceCardInputs> = {}): RepriceCardInputs {
  return {
    gameKey: "mtg",
    collectionGuid: COLLECTION_A,
    setCode: "neo",
    rarity: "rare",
    isFoil: false,
    condition: "NM",
    language: "en",
    prices: {
      orgMarket: 10,
      tcgMarket: 10,
      tcgLow: 8,
      tcgConditionMarket: 9.5,
      cmLow: 7,
      cmTrend: 9,
      cmAvg7: 9.2,
      cmAvg30: 9.4,
      ckRetail: 12,
    },
    listingCount: 20,
    trendPercent: { 7: 5, 30: -10 },
    cost: null,
    ...overrides,
  };
}

test("the first enabled matching rule wins", () => {
  const rules = [
    rule({ id: RULE_A, isEnabled: false, price: { inputs: ["tcgMarket"] } }),
    rule({ id: RULE_B, match: { setCodes: ["NEO"] }, price: { inputs: ["tcgLow"] } }),
    rule({ id: RULE_A, price: { inputs: ["ckRetail"] } }),
  ];
  assert.deepEqual(evaluatePricingRules(card(), rules, "USD"), { price: 8, ruleId: RULE_B, limit: null });
});

test("a language filter matches the copy's language", () => {
  const germanOnly = [rule({ match: { languages: ["de"] } })];
  assert.equal(evaluatePricingRules(card({ language: "de" }), germanOnly, "USD")?.price, 8);
  assert.equal(evaluatePricingRules(card({ language: "en" }), germanOnly, "USD"), null);
  assert.equal(evaluatePricingRules(card({ language: null }), germanOnly, "USD"), null);
  assert.equal(evaluatePricingRules(card({ language: null }), [rule({})], "USD")?.price, 8);
});

test("stored rules without languages match every language and old app saves keep them", () => {
  const { languages: _languages, ...oldMatch } = rule({}).match;
  const parsed = toSellPriceConfig({ rules: [{ ...rule({}), match: oldMatch }] });
  assert.deepEqual(parsed.rules[0]?.match.languages, []);
  const stored = toSellPriceConfig({ rules: [rule({ match: { languages: ["ja"] } })] });
  const fromOldApp = mergeSellPriceConfigUpdate(
    stored,
    { rules: [{ ...rule({}), match: oldMatch }] },
    new Date(),
  );
  assert.deepEqual(fromOldApp.rules[0]?.match.languages, ["ja"]);
});

test("a collection filter only prices cards in those collections", () => {
  const showcaseOnly = [rule({ match: { collectionGuids: [COLLECTION_A] } })];
  assert.equal(evaluatePricingRules(card(), showcaseOnly, "USD")?.price, 8);
  assert.equal(evaluatePricingRules(card({ collectionGuid: COLLECTION_B }), showcaseOnly, "USD"), null);
  assert.equal(evaluatePricingRules(card({ collectionGuid: null }), showcaseOnly, "USD"), null);
  const values = pricingRuleToFormValues(showcaseOnly[0]);
  assert.equal(values.coversAllCards, false);
  assert.deepEqual(formValuesToPricingRule(RULE_A, values).match.collectionGuids, [COLLECTION_A]);
  assert.deepEqual(
    formValuesToPricingRule(RULE_A, { ...values, coversAllCards: true }).match.collectionGuids,
    [],
  );
});

test("saves from apps that don't know the collection filter keep it", () => {
  const { collectionGuids: _collectionGuids, ...oldMatch } = rule({}).match;
  assert.deepEqual(toSellPriceConfig({ rules: [{ ...rule({}), match: oldMatch }] }).rules[0]?.match.collectionGuids, []);
  const stored = toSellPriceConfig({ rules: [rule({ match: { collectionGuids: [COLLECTION_A] } })] });
  const fromOldApp = mergeSellPriceConfigUpdate(stored, { rules: [{ ...rule({}), match: oldMatch }] }, new Date());
  assert.deepEqual(fromOldApp.rules[0]?.match.collectionGuids, [COLLECTION_A]);
  const cleared = mergeSellPriceConfigUpdate(stored, { rules: [rule({})] }, new Date());
  assert.deepEqual(cleared.rules[0]?.match.collectionGuids, []);
});

test("collection options follow the chosen game and keep selected and deleted collections", () => {
  const magic = { key: "mtg" } as Game;
  const pokemon = { key: "pokemon" } as Game;
  const collections = [
    { guid: COLLECTION_A, name: "Magic stock", game: magic },
    { guid: COLLECTION_B, name: "Pokemon stock", game: pokemon },
    { guid: "c", name: "My own", game: magic, isPrivate: true },
    { guid: "d", name: "All games", game: null },
  ];
  const guids = (gameKey: string, selected: string[] = []) =>
    pricedCollectionOptions(collections, gameKey, selected).map((option) => option.guid);
  assert.deepEqual(guids(""), [COLLECTION_A, COLLECTION_B]);
  assert.deepEqual(guids("mtg"), [COLLECTION_A]);
  assert.deepEqual(guids("mtg", [COLLECTION_B]), [COLLECTION_A, COLLECTION_B]);
  assert.deepEqual(pricedCollectionOptions(collections, "mtg", ["gone"]).at(-1), { guid: "gone", name: null });
});

test("inputs fall back in order and a rule without any input falls through", () => {
  const noLow = card({ prices: { ...card().prices, tcgLow: null } });
  assert.equal(
    evaluatePricingRules(noLow, [rule({ price: { inputs: ["tcgLow", "tcgMarket"] } })], "USD")?.price,
    10,
  );
  const rules = [rule({ id: RULE_A, price: { inputs: ["tcgLow"] } }), rule({ id: RULE_B, price: { inputs: ["ckRetail"] } })];
  assert.deepEqual(evaluatePricingRules(noLow, rules, "USD"), { price: 12, ruleId: RULE_B, limit: null });
});

test("inputs in another currency are never used", () => {
  assert.equal(evaluatePricingRules(card(), [rule({ price: { inputs: ["cmTrend"] } })], "USD"), null);
  assert.equal(evaluatePricingRules(card(), [rule({ price: { inputs: ["cmTrend"] } })], "EUR")?.price, 9);
  assert.deepEqual(pricingInputsForCurrency("EUR"), ["orgMarket", "cmLow", "cmTrend", "cmAvg7", "cmAvg30"]);
});

test("adjustments, floors, cost margin, bounds and rounding apply in order", () => {
  const undercut = rule({ price: { inputs: ["tcgLow"], adjustPercent: -10, floorInput: "tcgConditionMarket" } });
  assert.equal(evaluatePricingRules(card(), [undercut], "USD")?.price, 9.5);
  const withCost = rule({ price: { inputs: ["tcgLow"], minMarginOverCostPercent: 50 } });
  assert.equal(evaluatePricingRules(card({ cost: 6 }), [withCost], "USD")?.price, 9);
  const capped = rule({ price: { inputs: ["ckRetail"], maxPrice: 11, rounding: "ninetyNine" } });
  assert.equal(evaluatePricingRules(card(), [capped], "USD")?.price, 11);
  const minimum = rule({ price: { inputs: ["tcgLow"], adjustAmount: -10, minPrice: 0.25 } });
  assert.equal(evaluatePricingRules(card(), [minimum], "USD")?.price, 0.25);
});

test("the cost margin wins over the highest price", () => {
  const capped = rule({ price: { inputs: ["tcgLow"], maxPrice: 7, minMarginOverCostPercent: 50 } });
  assert.equal(evaluatePricingRules(card({ cost: 6 }), [capped], "USD")?.price, 9);
  assert.equal(evaluatePricingRules(card({ cost: null }), [capped], "USD")?.price, 7);
});

test("a price between two value bands counts as its rounded price", () => {
  const upTo499 = rule({ match: { maxBasePrice: 4.99 } });
  const from5 = rule({ match: { minBasePrice: 5 } });
  const between = card();
  const halfCent = { ...between, prices: { ...between.prices, orgMarket: 4.995 } };
  assert.equal(evaluatePricingRules(halfCent, [upTo499], "USD"), null);
  assert.ok(evaluatePricingRules(halfCent, [from5], "USD"));
});

test("stamped and special finish copies use their own TCGplayer prices", () => {
  const row: RepriceCardRow = {
    id: 1, guid: "g", game_key: "pokemon", card_name: "Charizard", card_set: "base1", card_rarity: "Rare",
    card_collector_number: "4", is_foil: false, condition: "NM", copy_language: "en",
    sell_markup_percent: null, sell_price_fixed: null, sell_price_currency: null,
    rule_sell_price: null, rule_sell_currency: null, rule_sell_rule_id: null, rule_priced_at: null,
    acquisition_cost: null, acquisition_currency: null,
    org_market: 10, current_source_price: 10, source_price_7_days_ago: null, source_price_30_days_ago: null,
    tcg_price: 10, tcg_price_foil: 20, ck_price: null, ck_price_foil: null,
    details: {
      priceRange: { low: 8, mid: null, high: null, market: 10, directLow: null },
      priceRangeFoil: { low: 15, mid: null, high: null, market: 20, directLow: null },
      finishPrices: { "Reverse Holo": { priceFoil: 3, lowPriceFoil: 2 }, Older: { priceFoil: 4 } },
      stampPrices: { "1st Edition": { price: 900, lowPrice: 700 } },
    },
  };
  const inputsOf = (overrides: Partial<RepriceCardRow>) =>
    repriceInputsFromRow({ ...row, ...overrides }, { source: "tcgplayer", conditionMultipliers: DEFAULT_CONDITION_MULTIPLIERS }, "USD").prices;
  assert.deepEqual([inputsOf({}).tcgMarket, inputsOf({}).tcgLow], [10, 8]);
  const stamped = inputsOf({ stamp: "1st Edition" });
  assert.deepEqual([stamped.tcgMarket, stamped.tcgLow], [900, 700]);
  const reverseHolo = inputsOf({ is_foil: true, foil_type: "Reverse Holo" });
  assert.deepEqual([reverseHolo.tcgMarket, reverseHolo.tcgLow], [3, 2]);
  const unlistedFinish = inputsOf({ is_foil: true, foil_type: "Cosmos" });
  assert.deepEqual([unlistedFinish.tcgMarket, unlistedFinish.tcgLow], [null, null]);
  const storedBeforeLowPrices = inputsOf({ is_foil: true, foil_type: "Older" });
  assert.deepEqual([storedBeforeLowPrices.tcgMarket, storedBeforeLowPrices.tcgLow], [4, null]);
});

test("match conditions cover finish, condition, price band, listings and trend", () => {
  const foilOnly = rule({ match: { finish: "foil" } });
  assert.equal(evaluatePricingRules(card(), [foilOnly], "USD"), null);
  assert.ok(evaluatePricingRules(card({ isFoil: true }), [foilOnly], "USD"));
  const played = rule({ match: { conditions: ["LP", "MP"] } });
  assert.equal(evaluatePricingRules(card(), [played], "USD"), null);
  assert.ok(evaluatePricingRules(card({ condition: "LP" }), [played], "USD"));
  assert.equal(evaluatePricingRules(card(), [rule({ match: { minBasePrice: 20 } })], "USD"), null);
  assert.equal(evaluatePricingRules(card(), [rule({ match: { maxListingCount: 5 } })], "USD"), null);
  assert.equal(evaluatePricingRules(card({ listingCount: null }), [rule({ match: { minListingCount: 1 } })], "USD"), null);
  assert.ok(evaluatePricingRules(card(), [rule({ match: { trendDays: 30, maxTrendPercent: -5 } })], "USD"));
  assert.equal(evaluatePricingRules(card(), [rule({ match: { trendDays: 7, maxTrendPercent: -5 } })], "USD"), null);
});

test("card overrides beat rule prices, which beat the everything-else rule", () => {
  const config: SellPriceConfig = toSellPriceConfig({ defaultMarkupPercent: 10, rounding: "none" });
  const ruled = { ...EMPTY_CARD_SELL_RULE, rulePrice: 7.5, ruleCurrency: "USD" };
  assert.equal(cardSellPrice(10, ruled, config, "USD"), 7.5);
  assert.equal(cardSellPrice(10, { ...ruled, ruleCurrency: "EUR" }, config, "USD"), 11);
  assert.equal(cardSellPrice(10, { ...ruled, markupPercent: 50 }, config, "USD"), 15);
  assert.equal(cardSellPrice(10, { ...ruled, fixedPrice: 3, fixedCurrency: "USD" }, config, "USD"), 3);
  assert.equal(cardSellPrice(10, EMPTY_CARD_SELL_RULE, config, "USD"), 11);
});

test("saving settings without rules keeps the stored rules", () => {
  const stored = toSellPriceConfig({
    defaultMarkupPercent: 5,
    rounding: "none",
    rules: [rule({})],
    autoRepriceAfterPriceSync: true,
    lastRepricedAt: "2026-11-01T00:00:00.000Z",
  });
  assert.equal(stored.rules.length, 1);
  const now = new Date("2026-11-28T12:00:00.000Z");
  const fromOldApp = mergeSellPriceConfigUpdate(stored, { defaultMarkupPercent: 20, rounding: "whole" }, now);
  assert.equal(fromOldApp.fallbackRule.price.adjustPercent, 5);
  assert.equal(fromOldApp.rules.length, 1);
  assert.equal(fromOldApp.autoRepriceAfterPriceSync, true);
  assert.equal(fromOldApp.rulesUpdatedAt, null);
  assert.equal(fromOldApp.lastRepricedAt, "2026-11-01T00:00:00.000Z");
  const cleared = mergeSellPriceConfigUpdate(stored, { ...stored, rules: [], lastRepricedAt: null }, now);
  assert.equal(cleared.rules.length, 0);
  assert.equal(cleared.rulesUpdatedAt, now.toISOString());
  assert.equal(cleared.lastRepricedAt, "2026-11-01T00:00:00.000Z");
});

test("the last automatic repricing run survives settings saves and bad data", () => {
  const run = { repricedAt: "2026-12-20T07:40:00.000Z", changedCount: 12 };
  const stored = toSellPriceConfig({ autoRepriceAfterPriceSync: true, lastAutoReprice: run });
  assert.deepEqual(stored.lastAutoReprice, run);
  const now = new Date("2026-12-21T12:00:00.000Z");
  assert.deepEqual(mergeSellPriceConfigUpdate(stored, { ...stored, lastAutoReprice: null }, now).lastAutoReprice, run);
  assert.deepEqual(mergeSellPriceConfigUpdate(stored, { autoRepriceAfterPriceSync: false }, now).lastAutoReprice, run);
  assert.equal(toSellPriceConfig({}).lastAutoReprice, null);
  assert.equal(toAutoRepriceRun({ repricedAt: "yesterday", changedCount: 3 }), null);
  assert.equal(toAutoRepriceRun({ repricedAt: run.repricedAt, changedCount: -1 }), null);
  assert.equal(toAutoRepriceRun({ repricedAt: run.repricedAt, changedCount: 1.5 }), null);
});

test("the everything-else rule prices cards no other rule fits", () => {
  const config = toSellPriceConfig({ defaultMarkupPercent: 10, rounding: "none" });
  const foilOnly = rule({ match: { finish: "foil" }, price: { inputs: ["tcgLow"] } });
  const rules = sellPricingRules({ ...config, rules: [foilOnly] });
  assert.deepEqual(evaluatePricingRules(card({ isFoil: true }), rules, "USD"), { price: 8, ruleId: RULE_A, limit: null });
  assert.deepEqual(evaluatePricingRules(card(), rules, "USD"), { price: 11, ruleId: FALLBACK_PRICING_RULE_ID, limit: null });
  const fallbackWithFilters = toSellPriceConfig({ fallbackRule: { ...rule({ match: { finish: "foil" } }) } });
  assert.equal(fallbackWithFilters.fallbackRule.match.finish, "any");
  assert.equal(fallbackWithFilters.fallbackRule.id, FALLBACK_PRICING_RULE_ID);
});

test("invalid stored rules are dropped", () => {
  const config = toSellPriceConfig({ rules: [rule({}), { id: "nope" }, rule({ price: { inputs: [] } })] });
  assert.equal(config.rules.length, 1);
});

test("reprice inputs read the finish and condition specific source data", () => {
  const row = {
    id: 1,
    guid: "33333333-3333-4333-8333-333333333333",
    game_key: "mtg",
    card_name: "Card",
    card_set: "neo",
    card_rarity: "rare",
    card_collector_number: "1",
    is_foil: true,
    condition: "LP",
    sell_markup_percent: null,
    sell_price_fixed: null,
    sell_price_currency: null,
    rule_sell_price: null,
    rule_sell_currency: null,
    rule_sell_rule_id: null,
    acquisition_cost: 4,
    acquisition_currency: "USD",
    org_market: "16",
    current_source_price: "20",
    source_price_7_days_ago: "16",
    source_price_30_days_ago: null,
    tcg_price: "10",
    tcg_price_foil: "20",
    ck_price: null,
    ck_price_foil: "30",
    details: {
      priceRange: { low: 8, market: 10 },
      priceRangeFoil: { low: 15, market: null },
      cardmarketPriceFoil: { low: 12, trend: 18, avg: 17, avg7: 17.5, avg30: 16 },
      priceFoilByCondition: { LP: 17 },
      listingCountFoilByCondition: { LP: 3 },
    },
  } satisfies RepriceCardRow;
  const multipliers = { NM: 100, LP: 80, MP: 60, HP: 40, DMG: 25 };
  const inputs = repriceInputsFromRow(row, { source: "tcgplayer", conditionMultipliers: multipliers }, "USD");
  assert.equal(inputs.prices.orgMarket, 16);
  assert.equal(inputs.prices.tcgMarket, 16);
  assert.equal(inputs.prices.tcgLow, 12);
  assert.equal(inputs.prices.tcgConditionMarket, 17);
  assert.equal(inputs.prices.cmTrend, 14.4);
  assert.equal(inputs.prices.ckRetail, 24);
  assert.equal(inputs.listingCount, 3);
  assert.equal(inputs.trendPercent[7], 25);
  assert.equal(inputs.trendPercent[30], null);
  assert.equal(inputs.cost, 4);
});

test("rules are described in plain language for both apps", () => {
  const context = {
    translate: (key: string, values?: Record<string, string | number>) =>
      values ? `${key}:${JSON.stringify(values)}` : key,
    formatPrice: (value: number) => `$${value.toFixed(2)}`,
    gameName: () => "Magic",
    collectionName: () => "Show case",
  };
  const description = describePricingRule(
    rule({
      match: { gameKeys: ["mtg"], finish: "foil", minBasePrice: 5 },
      price: { inputs: ["tcgLow", "tcgMarket"], adjustPercent: -5, minPrice: 1, rounding: "ninetyNine" },
    }),
    context,
  );
  assert.deepEqual(description.cards, [
    'summary.game:{"value":"Magic"}',
    "summary.finish.foil",
    `summary.value:${JSON.stringify({ value: 'summary.rangeAtLeast:{"min":"$5.00"}' })}`,
  ]);
  assert.deepEqual(description.price, [
    'summary.startsFrom:{"input":"inputs.tcgLow"}',
    'summary.fallbacks:{"inputs":"inputs.tcgMarket"}',
    'summary.lower:{"amount":"5%"}',
  ]);
  assert.deepEqual(description.limits, ['summary.minPrice:{"price":"$1.00"}', "rounding.ninetyNine"]);
  assert.deepEqual(describePricingRule(rule({}), context).cards, ["summary.allCards"]);
});

test("reprice reads price history only for trend days an enabled rule filters on", () => {
  assert.deepEqual([...pricingRuleTrendDays([rule({})])], []);
  assert.deepEqual([...pricingRuleTrendDays([rule({ match: { trendDays: 30, minTrendPercent: 5 } })])], [30]);
  assert.deepEqual(
    [...pricingRuleTrendDays([rule({ isEnabled: false, match: { trendDays: 7, maxTrendPercent: -5 } })])],
    [],
  );
  assert.deepEqual(
    [
      ...pricingRuleTrendDays([
        rule({ match: { trendDays: 7, maxTrendPercent: -5 } }),
        rule({ id: RULE_B, match: { trendDays: 30, minTrendPercent: 10 } }),
      ]),
    ].sort(),
    [30, 7],
  );
});
