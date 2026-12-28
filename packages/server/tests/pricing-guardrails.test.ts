import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_SELL_PRICE_CONFIG,
  marketplaceListingPrice,
  mergeSellPriceConfigUpdate,
  reachesPriceChangeLimit,
  toSellPriceConfig,
  type PriceWarningSettings,
} from "@magic-vault/shared";
import { adjustedSellPrices } from "../src/lib/marketplace-pricing";
import { heldPriceOf } from "../src/lib/reprice";

const LIMITS: PriceWarningSettings = {
  isEnabled: true,
  percent: 20,
  amount: null,
  minPrice: 1,
  holdsLargeChanges: true,
};
const ROW = {
  id: 7,
  rule_priced_at: new Date(),
  rule_sell_price: 10,
  rule_sell_currency: "USD",
  sell_price_fixed: null,
  sell_price_currency: null,
};
const RESULT = { price: 15, ruleId: "rule", limit: null };

test("a change reaches the limit by percent or by amount, compared by the cent", () => {
  assert.equal(reachesPriceChangeLimit(10, 12, LIMITS), true);
  assert.equal(reachesPriceChangeLimit(10, 11.99, LIMITS), false);
  assert.equal(reachesPriceChangeLimit(10, 8, LIMITS), true);
  assert.equal(reachesPriceChangeLimit(0.4, 0.9, LIMITS), false);
  assert.equal(reachesPriceChangeLimit(100, 105, { ...LIMITS, amount: 5 }), true);
  assert.equal(reachesPriceChangeLimit(10, 10, { ...LIMITS, percent: 0 }), false);
});

test("only a card a rule already priced is held", () => {
  assert.deepEqual(heldPriceOf(ROW, RESULT, 10, 15, "USD", LIMITS), {
    id: 7,
    previousPrice: 10,
    nextPrice: 15,
    ruleId: "rule",
    limit: null,
  });
  assert.equal(heldPriceOf(ROW, RESULT, 10, 11, "USD", LIMITS), null);
  assert.equal(heldPriceOf(ROW, RESULT, 10, 15, "USD", null), null);
  assert.equal(heldPriceOf({ ...ROW, rule_priced_at: null }, RESULT, 10, 15, "USD", LIMITS), null);
  assert.equal(heldPriceOf(ROW, RESULT, 10, 15, "EUR", LIMITS), null);
  assert.equal(heldPriceOf(ROW, null, 10, null, "USD", LIMITS), null);
  const fixed = { ...ROW, sell_price_fixed: 10, sell_price_currency: "USD" };
  assert.equal(heldPriceOf(fixed, RESULT, 10, 15, "USD", LIMITS), null);
});

test("a marketplace price is the sell price plus its adjustment, never free", () => {
  assert.equal(marketplaceListingPrice(10, 0), 10);
  assert.equal(marketplaceListingPrice(10, 13), 11.3);
  assert.equal(marketplaceListingPrice(1.15, 10), 1.27);
  assert.equal(marketplaceListingPrice(0.01, -50), 0.01);
  assert.deepEqual(
    [...adjustedSellPrices(new Map([["a", 20], ["b", null]]), -10)],
    [["a", 18], ["b", null]],
  );
});

test("settings saved by an app without the new fields keep them", () => {
  const stored = toSellPriceConfig({
    ...DEFAULT_SELL_PRICE_CONFIG,
    priceWarnings: LIMITS,
    marketplaces: { manapool: { adjustPercent: 5, sendsAfterReprice: true } },
  });
  assert.deepEqual(stored.marketplaces.tcgplayer, { adjustPercent: 0, sendsAfterReprice: false });
  const { holdsLargeChanges: _omitted, ...oldAppWarnings } = { ...LIMITS, percent: 30 };
  const saved = mergeSellPriceConfigUpdate(stored, { priceWarnings: oldAppWarnings }, new Date());
  assert.equal(saved.priceWarnings.percent, 30);
  assert.equal(saved.priceWarnings.holdsLargeChanges, true);
  assert.deepEqual(saved.marketplaces, stored.marketplaces);
});
