import assert from "node:assert/strict";
import { test } from "node:test";
import {
  evaluateCardBin,
  PRICE_SOURCE_FIELDS,
  PRICE_SOURCES,
  SCAN_RULE_MARKET_VALUE_CARD_KINGDOM_FIELD,
  SCAN_RULE_MARKET_VALUE_EUR_FIELD,
  SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE,
  SCAN_RULE_MARKET_VALUE_USD_FIELD,
  SCAN_RULE_PRICE_CURRENCY_BY_FIELD,
  toRuleCard,
  withPriceSourceRuleFieldsWhenReleased,
  withScanRuleFields,
  type BinConfig,
  type PlayingCard,
} from "@magic-vault/shared";

function bin(binNumber: number, value: number, isCatchAll = false): BinConfig {
  return {
    binNumber,
    isCatchAll,
    rules: {
      id: `rules-${binNumber}`,
      combinator: "and",
      conditions: isCatchAll
        ? []
        : [{ id: `${binNumber}-0`, field: SCAN_RULE_MARKET_VALUE_CARD_KINGDOM_FIELD, operator: "gte", value }],
    },
  } as BinConfig;
}

test("every price source has a numeric rule field priced in its own currency", () => {
  const fields = withScanRuleFields([], [], "mtg");
  for (const source of PRICE_SOURCES) {
    const field = SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE[source];
    const definition = fields.find((candidate) => candidate.field === field);
    assert.equal(definition?.type, "numeric", source);
    assert.equal(SCAN_RULE_PRICE_CURRENCY_BY_FIELD[field], PRICE_SOURCE_FIELDS[source].currency);
  }
});

test("the Card Kingdom price field is offered only for games Card Kingdom prices", () => {
  const offered = withScanRuleFields([], [], "pokemon").map((field) => field.field);
  assert.ok(offered.includes(SCAN_RULE_MARKET_VALUE_USD_FIELD));
  assert.ok(offered.includes(SCAN_RULE_MARKET_VALUE_EUR_FIELD));
  assert.ok(!offered.includes(SCAN_RULE_MARKET_VALUE_CARD_KINGDOM_FIELD));
});

test("rules read the Card Kingdom price for the scanned finish", () => {
  const fields = withScanRuleFields([], [], "mtg");
  const card = { id: "card", name: "Card", priceCardKingdom: 4, priceCardKingdomFoil: 12 } as PlayingCard;
  const bins = [bin(1, 10), bin(9, 0, true)];
  assert.equal(evaluateCardBin(toRuleCard(card, { isFoil: false }), bins, fields)?.binNumber, 9);
  assert.equal(evaluateCardBin(toRuleCard(card, { isFoil: true }), bins, fields)?.binNumber, 1);
});

test("price fields added after the first two stay hidden until released", () => {
  const fields = withScanRuleFields([], [], "mtg");
  const hidden = withPriceSourceRuleFieldsWhenReleased(fields, false).map((field) => field.field);
  assert.ok(hidden.includes(SCAN_RULE_MARKET_VALUE_USD_FIELD));
  assert.ok(hidden.includes(SCAN_RULE_MARKET_VALUE_EUR_FIELD));
  assert.ok(!hidden.includes(SCAN_RULE_MARKET_VALUE_CARD_KINGDOM_FIELD));
  assert.deepEqual(withPriceSourceRuleFieldsWhenReleased(fields, true), fields);
});
