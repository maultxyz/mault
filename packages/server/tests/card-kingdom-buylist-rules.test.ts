import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createDefaultRuleCondition,
  evaluateCardBin,
  isScanRuleField,
  SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELD,
  SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELDS,
  SCAN_RULE_CARD_KINGDOM_BUYLIST_PRICE_FIELD,
  toRuleCard,
  withCardKingdomBuylistRuleFieldsWhenReleased,
  withScanRuleFields,
  type BinCondition,
  type BinConfig,
  type PlayingCard,
  type ScanRuleState,
} from "@magic-vault/shared";
import { toCardKingdomPrice } from "../src/lib/card-search/cardkingdom-prices";
import type { CardKingdomPriceRow } from "../src/lib/interfaces/cardkingdom";

const ruleFields = withScanRuleFields([], ["Foil", "Surge Foil"], "mtg");

function record(buylist: number | null, buylistQty: number | null, isFoil = false) {
  return toCardKingdomPrice({
    productId: 1,
    scryfallId: "card",
    isFoil,
    setCode: "tst",
    number: "1",
    retail: 10,
    retailQty: 1,
    buylist,
    buylistQty,
    url: null,
    updatedAt: new Date(0),
  } satisfies CardKingdomPriceRow);
}

function bin(binNumber: number, conditions: Omit<BinCondition, "id">[], isCatchAll = false): BinConfig {
  return {
    binNumber,
    isCatchAll,
    rules: {
      id: `rules-${binNumber}`,
      combinator: "and",
      conditions: conditions.map((condition, index) => ({ ...condition, id: `${binNumber}-${index}` })),
    },
  } as BinConfig;
}

const onBuylist = (value: "true" | "false") => ({
  field: SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELD,
  operator: "equals" as const,
  value,
});
const buylistPrice = (operator: "gte" | "lt", value: number) => ({
  field: SCAN_RULE_CARD_KINGDOM_BUYLIST_PRICE_FIELD,
  operator,
  value,
});

function binFor(card: Partial<PlayingCard>, bins: BinConfig[], scan: ScanRuleState = {}) {
  return evaluateCardBin(toRuleCard(card, scan), [...bins, bin(9, [], true)], ruleFields)?.binNumber;
}

test("cards go to a yes or no bin by whether Card Kingdom is buying them", () => {
  const bins = [bin(1, [onBuylist("true")]), bin(2, [onBuylist("false")])];
  assert.equal(binFor({ cardKingdomPrice: record(2, 8) }, bins), 1);
  assert.equal(binFor({ cardKingdomPrice: record(2, 0) }, bins), 2);
  assert.equal(binFor({ cardKingdomPrice: record(null, 8) }, bins), 2);
  assert.equal(binFor({}, bins), 2);
});

test("cards priced before the buying quantity was stored match neither yes nor no", () => {
  const bins = [bin(1, [onBuylist("true")]), bin(2, [onBuylist("false")]), bin(3, [buylistPrice("lt", 100)])];
  assert.equal(binFor({ cardKingdomPrice: record(2, null) }, bins), 9);
});

test("cards go to bins by buylist price only while Card Kingdom is buying them", () => {
  const bins = [
    bin(1, [buylistPrice("gte", 5)]),
    bin(2, [buylistPrice("gte", 1), buylistPrice("lt", 5)]),
    bin(3, [buylistPrice("lt", 1)]),
  ];
  assert.equal(binFor({ cardKingdomPrice: record(5, 1) }, bins), 1);
  assert.equal(binFor({ cardKingdomPrice: record(4.99, 1) }, bins), 2);
  assert.equal(binFor({ cardKingdomPrice: record(0.05, 1) }, bins), 3);
  assert.equal(binFor({ cardKingdomPrice: record(20, 0) }, bins), 9);
  assert.equal(binFor({}, bins), 9);
});

test("the buylist follows the scanned copy's finish", () => {
  const bins = [bin(1, [buylistPrice("gte", 5)]), bin(2, [onBuylist("true")]), bin(3, [onBuylist("false")])];
  const card = { cardKingdomPrice: record(1, 4), cardKingdomPriceFoil: record(8, 4, true) };
  assert.equal(binFor(card, bins, { isFoil: false }), 2);
  assert.equal(binFor(card, bins, { isFoil: true }), 1);
  assert.equal(binFor({ ...card, mainFoilTypes: ["Foil"] }, bins, { isFoil: true, foilType: "Surge Foil" }), 3);
  assert.equal(binFor({ cardKingdomPrice: record(8, 4) }, bins, { isFoil: true }), 3);
});

test("rule editors offer the buylist fields for Magic only, once released", () => {
  const offered = (gameKey: string | null, isReleased: boolean) =>
    withCardKingdomBuylistRuleFieldsWhenReleased(withScanRuleFields([], [], gameKey), isReleased)
      .map((field) => field.field)
      .filter((field) => SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELDS.includes(field));
  assert.deepEqual(offered("mtg", true), SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELDS);
  assert.deepEqual(offered("mtg", false), []);
  assert.deepEqual(offered("pokemon", true), []);
  assert.deepEqual(offered(null, true), []);
  assert.ok(SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELDS.every((field) => isScanRuleField(field, ruleFields)));
});

test("a new condition never starts on a buylist field", () => {
  const condition = createDefaultRuleCondition(ruleFields, () => "new");
  assert.ok(condition && !SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELDS.includes(condition.field));
});
