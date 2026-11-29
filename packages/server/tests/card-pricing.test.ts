import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cardSellPrice,
  DEFAULT_SELL_PRICE_CONFIG,
  EMPTY_CARD_SELL_RULE,
  FALLBACK_PRICING_RULE_ID,
  toSellPriceConfig,
} from "@magic-vault/shared";

describe("cardSellPrice", () => {
  it("uses the market price when nothing is set", () => {
    assert.equal(cardSellPrice(10, EMPTY_CARD_SELL_RULE, DEFAULT_SELL_PRICE_CONFIG, "USD"), 10);
  });

  it("prices cards that were never repriced with the everything-else rule", () => {
    const config = toSellPriceConfig({ defaultMarkupPercent: 20, rounding: "ninetyNine" });
    assert.equal(cardSellPrice(10, EMPTY_CARD_SELL_RULE, config, "USD"), 12.99);
  });

  it("keeps a legacy card margin until it is converted", () => {
    const config = toSellPriceConfig({ defaultMarkupPercent: 20, rounding: "none" });
    const rule = { ...EMPTY_CARD_SELL_RULE, markupPercent: 50 };
    assert.equal(cardSellPrice(10, rule, config, "USD"), 15);
  });

  it("uses a fixed price only in the org currency", () => {
    const rule = { ...EMPTY_CARD_SELL_RULE, fixedPrice: 7.5, fixedCurrency: "USD" };
    assert.equal(cardSellPrice(10, rule, DEFAULT_SELL_PRICE_CONFIG, "USD"), 7.5);
    assert.equal(cardSellPrice(10, rule, DEFAULT_SELL_PRICE_CONFIG, "EUR"), 10);
  });

  it("has no price without a market price or a fixed price", () => {
    assert.equal(cardSellPrice(null, EMPTY_CARD_SELL_RULE, DEFAULT_SELL_PRICE_CONFIG, "USD"), null);
  });
});

describe("toSellPriceConfig", () => {
  it("turns an old default margin into the everything-else rule", () => {
    assert.deepEqual(toSellPriceConfig(null), DEFAULT_SELL_PRICE_CONFIG);
    const config = toSellPriceConfig({ defaultMarkupPercent: 5000, rounding: "whole" });
    assert.equal(config.fallbackRule.id, FALLBACK_PRICING_RULE_ID);
    assert.equal(config.fallbackRule.price.adjustPercent, 1000);
    assert.equal(config.fallbackRule.price.rounding, "whole");
    assert.deepEqual(config.fallbackRule.price.inputs, ["orgMarket"]);
  });
});
