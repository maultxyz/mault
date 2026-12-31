import assert from "node:assert/strict";
import { test } from "node:test";
import {
  evaluateCardBin,
  PRICE_SOURCE_FIELDS,
  PRICE_SOURCES,
  SCAN_RULE_CARD_KINGDOM_STOCK_FIELD,
  SCAN_RULE_CARDMARKET_AVG30_FIELD,
  SCAN_RULE_CARDMARKET_AVG7_FIELD,
  SCAN_RULE_CARDMARKET_LOW_FIELD,
  SCAN_RULE_MARKET_VALUE_CARD_KINGDOM_FIELD,
  SCAN_RULE_MARKET_VALUE_MANAPOOL_FIELD,
  SCAN_RULE_PRICE_FIGURE_FIELDS,
  SCAN_RULE_TCGPLAYER_LOW_FIELD,
  SCAN_RULE_MARKET_VALUE_EUR_FIELD,
  SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE,
  SCAN_RULE_MARKET_VALUE_USD_FIELD,
  SCAN_RULE_PRICE_CURRENCY_BY_FIELD,
  toRuleCard,
  withManapoolPriceRuleFieldWhenReleased,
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

const figureCard = {
  id: "card",
  name: "Interstellar Effigy",
  mainFoilTypes: ["Traditional"],
  priceRange: { low: 0.28, market: null },
  priceRangeFoil: { low: 2, market: null },
  cardmarketPrice: { low: 0.14, trend: null, avg: null, avg7: 0.2, avg30: 0.3 },
  cardmarketPriceFoil: { low: 0.25, trend: null, avg: null, avg7: null, avg30: null },
  cardKingdomPrice: { retail: 0.35, buylist: 0.01, inStock: 20, url: null },
  cardKingdomPriceFoil: { retail: 0.49, buylist: 0.1, inStock: 8, url: null },
} as unknown as PlayingCard;

function scanValues(isFoil: boolean, stamp?: string) {
  return (toRuleCard(figureCard, { isFoil, stamp }) as unknown as { $scan: Record<string, unknown> }).$scan;
}

test("price figure fields read the scanned finish", () => {
  assert.deepEqual(
    [SCAN_RULE_TCGPLAYER_LOW_FIELD, SCAN_RULE_CARDMARKET_LOW_FIELD, SCAN_RULE_CARDMARKET_AVG7_FIELD, SCAN_RULE_CARDMARKET_AVG30_FIELD, SCAN_RULE_CARD_KINGDOM_STOCK_FIELD].map((field) => scanValues(false)[field]),
    [0.28, 0.14, 0.2, 0.3, 20],
  );
  assert.deepEqual(
    [SCAN_RULE_TCGPLAYER_LOW_FIELD, SCAN_RULE_CARDMARKET_LOW_FIELD, SCAN_RULE_CARDMARKET_AVG7_FIELD, SCAN_RULE_CARD_KINGDOM_STOCK_FIELD].map((field) => scanValues(true)[field]),
    [2, 0.25, null, 8],
  );
});

test("price figure fields never stand in for a stamped copy", () => {
  const values = scanValues(false, "1st Edition");
  for (const field of SCAN_RULE_PRICE_FIGURE_FIELDS) assert.equal(values[field], null, field);
});

test("price figure fields follow their price source's games and are hidden until released", () => {
  const pokemon = withScanRuleFields([], [], "pokemon").map((field) => field.field);
  assert.ok(pokemon.includes(SCAN_RULE_CARDMARKET_LOW_FIELD));
  assert.ok(!pokemon.includes(SCAN_RULE_CARD_KINGDOM_STOCK_FIELD));
  const released = withPriceSourceRuleFieldsWhenReleased(withScanRuleFields([], [], "mtg"), false).map((field) => field.field);
  for (const field of SCAN_RULE_PRICE_FIGURE_FIELDS) assert.ok(!released.includes(field), field);
  assert.equal(SCAN_RULE_PRICE_CURRENCY_BY_FIELD[SCAN_RULE_CARD_KINGDOM_STOCK_FIELD], undefined);
});

test("the Mana Pool price field reads the scanned finish, only for Magic and once released", () => {
  const card = { id: "bolt", priceManapool: 3, priceManapoolFoil: 9 } as PlayingCard;
  const valueOf = (isFoil: boolean, stamp?: string) =>
    (toRuleCard(card, { isFoil, stamp }) as unknown as { $scan: Record<string, unknown> }).$scan[
      SCAN_RULE_MARKET_VALUE_MANAPOOL_FIELD
    ];
  assert.deepEqual([valueOf(false), valueOf(true), valueOf(false, "Judge")], [3, 9, null]);
  assert.ok(!withScanRuleFields([], [], "pokemon").some((field) => field.field === SCAN_RULE_MARKET_VALUE_MANAPOOL_FIELD));
  const released = withPriceSourceRuleFieldsWhenReleased(withScanRuleFields([], [], "mtg"), false);
  assert.ok(!released.some((field) => field.field === SCAN_RULE_MARKET_VALUE_MANAPOOL_FIELD));
  const priceFields = withPriceSourceRuleFieldsWhenReleased(withScanRuleFields([], [], "mtg"), true);
  const hasManapoolField = (fields: typeof priceFields) =>
    fields.some((field) => field.field === SCAN_RULE_MARKET_VALUE_MANAPOOL_FIELD);
  assert.ok(!hasManapoolField(withManapoolPriceRuleFieldWhenReleased(priceFields, false)));
  assert.ok(hasManapoolField(withManapoolPriceRuleFieldWhenReleased(priceFields, true)));
});
