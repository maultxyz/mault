import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_ORG_PRICING,
  DEFAULT_SELL_PRICE_CONFIG,
  FALLBACK_PRICING_RULE_ID,
  type PricingRule,
  type SellPriceConfig,
} from "@magic-vault/shared";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import {
  cardPriceChangeFromRow,
  manualSellPriceChanges,
  pricingRuleNames,
} from "../src/lib/card-price-changes";
import type { CardPriceChangeInsert } from "../src/lib/interfaces/card-price-changes";
import type { RepriceCardRow } from "../src/lib/interfaces/reprice";
import { runReprice } from "../src/lib/reprice";

const UNDERCUT_RULE_ID = "11111111-1111-4111-8111-111111111111";
const dialect = new PgDialect();

const undercutRule: PricingRule = {
  id: UNDERCUT_RULE_ID,
  name: "Undercut",
  isEnabled: true,
  match: {
    gameKeys: [],
    setCodes: [],
    rarities: [],
    finish: "any",
    conditions: [],
    minBasePrice: null,
    maxBasePrice: null,
    minListingCount: null,
    maxListingCount: null,
    trendDays: 7,
    minTrendPercent: null,
    maxTrendPercent: null,
  },
  price: {
    inputs: ["orgMarket"],
    adjustPercent: -10,
    adjustAmount: 0,
    floorInput: null,
    minPrice: null,
    maxPrice: null,
    minMarginOverCostPercent: null,
    rounding: "none",
  },
};

const config: SellPriceConfig = { ...DEFAULT_SELL_PRICE_CONFIG, rules: [undercutRule] };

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
    condition: "NM",
    sell_markup_percent: null,
    sell_price_fixed: null,
    sell_price_currency: null,
    rule_sell_price: null,
    rule_sell_currency: null,
    rule_sell_rule_id: null,
    rule_priced_at: null,
    acquisition_cost: null,
    acquisition_currency: null,
    org_market: "10",
    current_source_price: "10",
    source_price_7_days_ago: null,
    source_price_30_days_ago: null,
    tcg_price: "10",
    tcg_price_foil: null,
    ck_price: null,
    ck_price_foil: null,
    details: null,
    ...overrides,
  };
}

function fakeRunner(pages: RepriceCardRow[][]) {
  const inserted: CardPriceChangeInsert[] = [];
  const runner = {
    execute: async (query: SQL) =>
      dialect.sqlToQuery(query).sql.includes("SELECT cc.id") ? { rows: pages.shift() ?? [] } : { rows: [] },
    insert: () => ({
      values: async (values: CardPriceChangeInsert[]) => {
        inserted.push(...values);
      },
    }),
  };
  return { runner: runner as unknown as Parameters<typeof runReprice>[0], inserted };
}

test("an applied reprice records every card whose price changed, with source, user and rule name", async () => {
  const repricedCard = cardRow({ id: 1 });
  const fixedPriceCard = cardRow({
    id: 2,
    guid: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    sell_price_fixed: 5,
    sell_price_currency: "USD",
  });
  const { runner, inserted } = fakeRunner([[repricedCard, fixedPriceCard]]);
  const summary = await runReprice(runner, "org-1", DEFAULT_ORG_PRICING, config, {}, {
    apply: true,
    onlyUnpriced: false,
    changeSource: "reprice",
    userId: "user-1",
  });
  assert.equal(summary.changedCount, 1);
  assert.equal(inserted.length, 1);
  const [change] = inserted;
  assert.equal(change.scanGuid, repricedCard.guid);
  assert.equal(change.source, "reprice");
  assert.equal(change.userId, "user-1");
  assert.equal(change.ruleId, UNDERCUT_RULE_ID);
  assert.equal(change.ruleName, "Undercut");
  assert.ok(change.nextPrice != null && change.previousPrice != null && change.nextPrice < change.previousPrice);
});

test("a reprice preview records nothing", async () => {
  const { runner, inserted } = fakeRunner([[cardRow({})]]);
  const summary = await runReprice(runner, "org-1", DEFAULT_ORG_PRICING, config, {}, {
    apply: false,
    onlyUnpriced: false,
    changeSource: "reprice",
    userId: "user-1",
  });
  assert.equal(summary.changedCount, 1);
  assert.equal(inserted.length, 0);
});

test("every changed card is recorded even past the preview row limit", async () => {
  const rows = Array.from({ length: 120 }, (_, index) =>
    cardRow({ id: index + 1, guid: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}` }),
  );
  const { runner, inserted } = fakeRunner([rows]);
  await runReprice(runner, "org-1", DEFAULT_ORG_PRICING, config, {}, {
    apply: true,
    onlyUnpriced: true,
    changeSource: "newCard",
    userId: null,
  });
  assert.equal(inserted.length, 120);
  assert.ok(inserted.every((change) => change.source === "newCard" && change.userId === null));
});

test("rule names leave out the everything-else rule", () => {
  const names = pricingRuleNames({
    ...config,
    rules: [undercutRule, { ...undercutRule, id: FALLBACK_PRICING_RULE_ID, name: "Everything else" }],
  });
  assert.deepEqual([...names], [[UNDERCUT_RULE_ID, "Undercut"]]);
});

test("a manual price change records only cards whose effective price moved", () => {
  const changedCard = cardRow({ id: 1 });
  const unchangedCard = cardRow({ id: 2, guid: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" });
  const changes = manualSellPriceChanges({
    orgId: "org-1",
    currency: "USD",
    userId: "user-2",
    config,
    pricesBefore: new Map([
      [changedCard.guid, { row: changedCard, price: 10 }],
      [unchangedCard.guid, { row: unchangedCard, price: 4 }],
    ]),
    pricesAfter: new Map([
      [changedCard.guid, { row: changedCard, price: 12.5 }],
      [unchangedCard.guid, { row: unchangedCard, price: 4 }],
    ]),
    keepsRulePrice: false,
  });
  assert.equal(changes.length, 1);
  assert.deepEqual(
    { previousPrice: changes[0].previousPrice, nextPrice: changes[0].nextPrice, source: changes[0].source, userId: changes[0].userId, ruleId: changes[0].ruleId },
    { previousPrice: 10, nextPrice: 12.5, source: "manual", userId: "user-2", ruleId: null },
  );
});

test("a change row snapshots the card so it survives the card being deleted", () => {
  const change = cardPriceChangeFromRow(
    cardRow({ is_foil: true, condition: "LP" }),
    { previousPrice: null, nextPrice: 3, ruleId: UNDERCUT_RULE_ID },
    { orgId: "org-1", currency: "USD", source: "autoReprice", userId: null, ruleNames: pricingRuleNames(config) },
  );
  assert.equal(change.cardName, "Lightning Bolt");
  assert.equal(change.setCode, "m11");
  assert.equal(change.collectorNumber, "149");
  assert.equal(change.isFoil, true);
  assert.equal(change.condition, "LP");
  assert.equal(change.ruleName, "Undercut");
});
