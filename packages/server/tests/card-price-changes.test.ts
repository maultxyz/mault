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
import type { AuditEntry, AuditRecorder } from "../src/lib/interfaces/audit";
import type { CardPriceChangeDetails } from "../src/lib/interfaces/card-price-changes";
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

function fakeRunner(pages: RepriceCardRow[][], actorUserId: string | null) {
  const inserted: AuditEntry[] = [];
  const runner = {
    execute: async (query: SQL) =>
      dialect.sqlToQuery(query).sql.includes("SELECT cc.id") ? { rows: pages.shift() ?? [] } : { rows: [] },
  };
  const audit: AuditRecorder = {
    actor: {
      orgId: "org-1",
      actorKind: actorUserId ? "user" : "automatic",
      actorUserId,
      impersonatedByUserId: null,
      apiKeyGuid: null,
    },
    record: async (entry) => {
      inserted.push(entry);
    },
    recordMany: async (entries) => {
      inserted.push(...entries);
    },
  };
  return { runner: runner as unknown as Parameters<typeof runReprice>[0], audit, inserted };
}

function detailsOf(entry: AuditEntry): CardPriceChangeDetails {
  return entry.details as CardPriceChangeDetails;
}

function priceOf(value: unknown): number | null {
  return (value as { price: number | null }).price;
}

test("an applied reprice records every card whose price changed, with source, user and rule name", async () => {
  const repricedCard = cardRow({ id: 1 });
  const fixedPriceCard = cardRow({
    id: 2,
    guid: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    sell_price_fixed: 5,
    sell_price_currency: "USD",
  });
  const { runner, audit, inserted } = fakeRunner([[repricedCard, fixedPriceCard]], "user-1");
  const summary = await runReprice(runner, "org-1", DEFAULT_ORG_PRICING, config, {}, {
    apply: true,
    onlyUnpriced: false,
    changeSource: "reprice",
    audit,
  });
  assert.equal(summary.changedCount, 1);
  assert.equal(inserted.length, 1);
  const [change] = inserted;
  assert.equal(change.entityType, "collectionCard");
  assert.equal(change.entityId, repricedCard.id);
  assert.equal(change.action, "card.sellPriceChanged");
  assert.equal(detailsOf(change).scanGuid, repricedCard.guid);
  assert.equal(detailsOf(change).source, "reprice");
  assert.equal(detailsOf(change).ruleId, UNDERCUT_RULE_ID);
  assert.equal(detailsOf(change).ruleName, "Undercut");
  const previousPrice = priceOf(change.before);
  const nextPrice = priceOf(change.after);
  assert.ok(nextPrice != null && previousPrice != null && nextPrice < previousPrice);
});

test("a reprice preview records nothing", async () => {
  const { runner, audit, inserted } = fakeRunner([[cardRow({})]], "user-1");
  const summary = await runReprice(runner, "org-1", DEFAULT_ORG_PRICING, config, {}, {
    apply: false,
    onlyUnpriced: false,
    changeSource: "reprice",
    audit,
  });
  assert.equal(summary.changedCount, 1);
  assert.equal(inserted.length, 0);
});

test("every changed card is recorded even past the preview row limit", async () => {
  const rows = Array.from({ length: 120 }, (_, index) =>
    cardRow({ id: index + 1, guid: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}` }),
  );
  const { runner, audit, inserted } = fakeRunner([rows], null);
  await runReprice(runner, "org-1", DEFAULT_ORG_PRICING, config, {}, {
    apply: true,
    onlyUnpriced: true,
    changeSource: "newCard",
    audit,
  });
  assert.equal(inserted.length, 120);
  assert.ok(inserted.every((change) => detailsOf(change).source === "newCard"));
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
    currency: "USD",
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
    { previousPrice: changes[0].previousPrice, nextPrice: changes[0].nextPrice, source: changes[0].source, ruleId: changes[0].ruleId },
    { previousPrice: 10, nextPrice: 12.5, source: "manual", ruleId: null },
  );
});

test("a change row snapshots the card so it survives the card being deleted", () => {
  const change = cardPriceChangeFromRow(
    cardRow({ is_foil: true, condition: "LP" }),
    { previousPrice: null, nextPrice: 3, ruleId: UNDERCUT_RULE_ID },
    { currency: "USD", source: "autoReprice", ruleNames: pricingRuleNames(config) },
  );
  assert.equal(change.cardName, "Lightning Bolt");
  assert.equal(change.setCode, "m11");
  assert.equal(change.collectorNumber, "149");
  assert.equal(change.isFoil, true);
  assert.equal(change.condition, "LP");
  assert.equal(change.ruleName, "Undercut");
});
