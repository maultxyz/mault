import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import {
  BUSINESS_AGING_STOCK_DAYS,
  BUSINESS_OVERVIEW_RECENT_SALES,
  BUSINESS_OVERVIEW_SALES_DAYS,
  BUSINESS_STAGES,
  businessStageWork,
  nextBusinessStage,
  previousBusinessStage,
  percentChange,
  type BusinessOverview,
  type BusinessOverviewWorkflow,
} from "@magic-vault/shared";
import { drizzle } from "drizzle-orm/pglite";
import type { Transaction } from "../src/db";
import * as schema from "../src/db/schema";
import {
  businessOverviewWithoutSales,
  businessWorkflowForAccess,
  loadBusinessWorkflow,
  loadPricingWork,
  loadTakeDownCardCount,
  sellThroughPercent,
} from "../src/lib/business-workflow";
import { loadSalesWindows } from "../src/lib/business-workflow-sales";
import { loadInventoryOverview } from "../src/lib/business-workflow-stock";
import { loadPricingAttentionPage } from "../src/lib/pricing-attention";

const ORG = "org-a";
const client = new PGlite();
const tx = drizzle(client, { schema }) as unknown as Transaction;
const NO_PRICING = { includesPricingAttention: false, includesPriceWarnings: false };

before(async () => {
  await client.exec(`
    CREATE TABLE org_settings (org_id text, price_source text, condition_multipliers jsonb,
      buylist_config jsonb, sell_config jsonb, business_permissions jsonb, employee_titles jsonb);
    CREATE TABLE games (id int, key text);
    CREATE TABLE collections (id int, guid uuid DEFAULT gen_random_uuid(), name text, game_id int DEFAULT 1,
      lang text DEFAULT 'en', is_private boolean DEFAULT false, is_deleted boolean DEFAULT false);
    CREATE TABLE storage_locations (id int, is_private boolean, is_deleted boolean DEFAULT false);
    CREATE TABLE intake_lots (id int, org_id text, status text, card_count int, paid_total float8, currency text,
      accepted_at timestamp, is_deleted boolean DEFAULT false);
    CREATE TABLE collection_cards (id serial, guid uuid DEFAULT gen_random_uuid(), org_id text DEFAULT '${ORG}',
      collection_id int DEFAULT 1, location_id int, intake_lot_id int, card_id text DEFAULT 'bolt', card_lang text,
      card_name text, card_set text, card_collector_number text, language text, condition text DEFAULT 'NM',
      is_foil boolean DEFAULT false, foil_type text, stamp text, scanned_at timestamp DEFAULT now(),
      acquired_at timestamp, ready_to_list_at timestamp, marketplace_listings jsonb DEFAULT '{}',
      sell_markup_percent float8, sell_price_fixed float8, sell_price_currency text, rule_sell_price float8,
      rule_sell_currency text, rule_sell_rule_id text, rule_sell_limit text, rule_priced_at timestamp);
    CREATE TABLE card_prices (game_key text, lang text, card_id text, price float8, price_foil float8,
      price_eur float8, price_eur_foil float8, price_card_kingdom float8, price_card_kingdom_foil float8, details jsonb);
    CREATE TABLE held_card_prices (collection_card_id int, org_id text, currency text, previous_price float8,
      next_price float8, rule_id text, rule_limit text, held_at timestamp DEFAULT now());
    CREATE TABLE card_price_watches (collection_card_id int, org_id text, warned_at timestamp);
    CREATE TABLE marketplace_stock_removals (org_id text, marketplace text);
    CREATE TABLE card_sales (id serial, guid uuid DEFAULT gen_random_uuid(), org_id text DEFAULT '${ORG}',
      card_name text DEFAULT 'Bolt', set_code text, collector_number text, is_foil boolean DEFAULT false,
      condition text DEFAULT 'NM', sale_price float8, acquisition_cost float8, currency text DEFAULT 'USD',
      sales_channel text, intake_lot_id int, sold_at timestamp);
    INSERT INTO games VALUES (1, 'mtg');
    INSERT INTO card_prices (game_key, lang, card_id, price) VALUES ('mtg', 'en', 'bolt', 2);
  `);
});

beforeEach(async () => {
  await client.exec(`
    TRUNCATE collections, storage_locations, intake_lots, collection_cards, held_card_prices,
      card_price_watches, marketplace_stock_removals, card_sales;
    INSERT INTO collections (id, name, is_private, is_deleted) VALUES
      (1, 'Singles', false, false), (2, 'Mine', true, false), (3, 'Old', false, true);
    INSERT INTO storage_locations (id, is_private) VALUES (1, true);
  `);
});

function daysAgo(days: number): string {
  return `date_trunc('day', now() AT TIME ZONE 'UTC') - interval '${days} days'`;
}

test("stock counts only live, public, accepted copies and ages them from the day they came in", async () => {
  await client.exec(`
    INSERT INTO intake_lots (id, org_id, status) VALUES (1, '${ORG}', 'open'), (2, '${ORG}', 'accepted');
    INSERT INTO collection_cards (scanned_at, acquired_at, ready_to_list_at, marketplace_listings) VALUES
      (now(), NULL, NULL, '{}'),
      (${daysAgo(BUSINESS_AGING_STOCK_DAYS + 1)}, NULL, now(), '{}'),
      (now(), ${daysAgo(BUSINESS_AGING_STOCK_DAYS + 1)}, NULL, '{"tcgplayer":"2026-01-01T00:00:00Z"}'),
      (${daysAgo(BUSINESS_AGING_STOCK_DAYS + 1)}, now(), NULL, '{}');
    INSERT INTO collection_cards (intake_lot_id) VALUES (1), (2);
    INSERT INTO collection_cards (collection_id, scanned_at) VALUES
      (2, ${daysAgo(400)}), (3, ${daysAgo(400)});
    INSERT INTO collection_cards (location_id) VALUES (1);
    INSERT INTO collection_cards (org_id) VALUES ('org-b');
  `);
  const { stock, marketplaces } = await loadInventoryOverview(tx, ORG);
  assert.deepEqual(stock, { stockCardCount: 5, agingCardCount: 3 });
  assert.equal(marketplaces.listingReadiness.readyCardCount, 1);
  assert.equal(marketplaces.listingReadiness.notReadyCardCount, 3);
  assert.equal(marketplaces.marketplaceListings.find(({ marketplace }) => marketplace === "tcgplayer")?.listedCardCount, 1);
});

test("the previous sales window ends the day before the current one and follows the same rules", async () => {
  await client.exec(`
    INSERT INTO card_sales (sale_price, acquisition_cost, currency, sold_at) VALUES
      (10, 4, 'USD', ${daysAgo(BUSINESS_OVERVIEW_SALES_DAYS - 1)}),
      (20, 5, 'USD', ${daysAgo(BUSINESS_OVERVIEW_SALES_DAYS)}),
      (7, NULL, 'USD', ${daysAgo(BUSINESS_OVERVIEW_SALES_DAYS * 2 - 1)}),
      (99, 1, 'EUR', ${daysAgo(BUSINESS_OVERVIEW_SALES_DAYS)}),
      (50, 1, 'USD', ${daysAgo(BUSINESS_OVERVIEW_SALES_DAYS * 2)});
  `);
  const { sales, previousSales } = await loadSalesWindows(tx, ORG, "USD", { includesPreviousWindow: true });
  assert.equal(sales.history.length, BUSINESS_OVERVIEW_SALES_DAYS);
  assert.deepEqual([sales.cardCount, sales.total, sales.costOfSold, sales.profit, sales.costedCount], [1, 10, 4, 6, 1]);
  assert.deepEqual(previousSales, { cardCount: 3, total: 27, profit: 15 });
  const currentOnly = await loadSalesWindows(tx, ORG, "USD", { includesPreviousWindow: false });
  assert.deepEqual(currentOnly.sales, sales);
});

test("bought cards, days to sell and recent sales come from accepted intakes and the sales log", async () => {
  await client.exec(`
    INSERT INTO intake_lots (id, org_id, status, card_count, paid_total, currency, accepted_at, is_deleted) VALUES
      (1, '${ORG}', 'accepted', 10, 25.5, 'USD', ${daysAgo(4)}, false),
      (2, '${ORG}', 'accepted', 3, 40, 'EUR', ${daysAgo(2)}, false),
      (3, '${ORG}', 'accepted', 9, 90, 'USD', ${daysAgo(BUSINESS_OVERVIEW_SALES_DAYS)}, false),
      (4, '${ORG}', 'cancelled', 9, 90, 'USD', ${daysAgo(1)}, false),
      (5, '${ORG}', 'accepted', 9, 90, 'USD', ${daysAgo(1)}, true),
      (6, 'org-b', 'accepted', 9, 90, 'USD', ${daysAgo(1)}, false);
    INSERT INTO card_sales (card_name, intake_lot_id, sale_price, sales_channel, sold_at) VALUES
      ('A', 1, 3, 'tcgplayer', ${daysAgo(3)}),
      ('B', 3, 3, 'unknown', ${daysAgo(2)}),
      ('C', NULL, 3, NULL, ${daysAgo(1)}),
      ('D', 5, 3, NULL, ${daysAgo(0)});
    INSERT INTO card_sales (org_id, card_name, sold_at) VALUES ('org-b', 'E', now());
  `);
  const load = (includesSalesChannels: boolean) =>
    loadBusinessWorkflow(tx, ORG, {
      ...NO_PRICING,
      takeDownMarketplaces: [],
      currency: "USD",
      stock: { stockCardCount: 12, agingCardCount: 1 },
      salesWindows: {
        sales: { cardCount: 4, total: 12, costOfSold: 0, profit: 0, costedCount: 0, currency: "USD", history: [] },
        previousSales: { cardCount: 0, total: 0, profit: 0 },
      },
      includesSalesChannels,
    });
  const workflow = await load(true);
  assert.deepEqual(workflow.bought, { intakeCount: 2, cardCount: 13, paidTotal: 25.5 });
  assert.equal(workflow.averageDaysToSell, (1 + BUSINESS_OVERVIEW_SALES_DAYS - 2) / 2);
  assert.equal(workflow.sellThroughPercent, 25);
  assert.equal(workflow.pricing, null);
  assert.deepEqual(
    workflow.recentSales.map(({ cardName, salesChannel }) => [cardName, salesChannel]),
    [["D", null], ["C", null], ["B", null], ["A", "tcgplayer"]],
  );
  assert.ok((await load(false)).recentSales.every(({ salesChannel }) => salesChannel === null));
});

test("recent sales stop at the shown number and an empty shop has no averages", async () => {
  const emptyInput = {
    ...NO_PRICING,
    takeDownMarketplaces: [],
    currency: "USD",
    stock: (await loadInventoryOverview(tx, ORG)).stock,
    salesWindows: await loadSalesWindows(tx, ORG, "USD", { includesPreviousWindow: true }),
    includesSalesChannels: true,
  };
  const empty = await loadBusinessWorkflow(tx, ORG, emptyInput);
  assert.deepEqual(empty.bought, { intakeCount: 0, cardCount: 0, paidTotal: 0 });
  assert.deepEqual([empty.sellThroughPercent, empty.averageDaysToSell], [null, null]);
  assert.deepEqual(empty.recentSales, []);
  await client.exec(`INSERT INTO card_sales (sold_at)
    SELECT now() FROM generate_series(1, ${BUSINESS_OVERVIEW_RECENT_SALES + 1})`);
  assert.equal((await loadBusinessWorkflow(tx, ORG, emptyInput)).recentSales.length, BUSINESS_OVERVIEW_RECENT_SALES);
});

test("take downs count only the marketplaces the organization can use", async () => {
  await client.exec(`INSERT INTO marketplace_stock_removals VALUES
    ('${ORG}', 'tcgplayer'), ('${ORG}', 'tcgplayer'), ('${ORG}', 'cardmarket'), ('org-b', 'tcgplayer')`);
  assert.equal(await loadTakeDownCardCount(tx, ORG, ["tcgplayer"]), 2);
  assert.equal(await loadTakeDownCardCount(tx, ORG, ["tcgplayer", "cardmarket"]), 3);
  assert.equal(await loadTakeDownCardCount(tx, ORG, []), 0);
});

test("pricing work matches the Pricing page and leaves out counts whose flag is off", async () => {
  await client.exec(`
    INSERT INTO collection_cards (id, card_id, rule_priced_at, rule_sell_price, rule_sell_currency, collection_id) VALUES
      (101, 'unpriced', now(), NULL, NULL, 1),
      (102, 'unpriced', NULL, NULL, NULL, 1),
      (103, 'bolt', now(), NULL, NULL, 1),
      (104, 'bolt', now(), 2, 'USD', 1),
      (105, 'unpriced', now(), NULL, NULL, 2);
    INSERT INTO held_card_prices (collection_card_id, org_id, currency, previous_price, next_price, rule_id)
      VALUES (104, '${ORG}', 'USD', 2, 9, 'rule');
    INSERT INTO card_price_watches VALUES (103, '${ORG}', now()), (104, '${ORG}', now()), (102, '${ORG}', NULL);
  `);
  const both = await loadPricingWork(tx, ORG, { includesPricingAttention: true, includesPriceWarnings: true });
  assert.deepEqual(both, { noPriceCardCount: 1, heldPriceCardCount: 1, priceWarningCardCount: 2 });
  assert.equal((await loadPricingAttentionPage(tx, ORG, "noPrice", 1, "")).total, both?.noPriceCardCount);
  assert.equal((await loadPricingAttentionPage(tx, ORG, "held", 1, "")).total, both?.heldPriceCardCount);
  assert.deepEqual(await loadPricingWork(tx, ORG, { includesPricingAttention: false, includesPriceWarnings: true }), {
    noPriceCardCount: 0,
    heldPriceCardCount: 0,
    priceWarningCardCount: 2,
  });
  assert.equal(await loadPricingWork(tx, ORG, NO_PRICING), null);
});

const workflow: BusinessOverviewWorkflow = {
  stockCardCount: 100,
  agingCardCount: 5,
  pricing: { noPriceCardCount: 1, heldPriceCardCount: 2, priceWarningCardCount: 3 },
  takeDownCardCount: 4,
  bought: { intakeCount: 1, cardCount: 2, paidTotal: 3 },
  previousSales: { cardCount: 1, total: 2, profit: 1 },
  sellThroughPercent: 10,
  averageDaysToSell: 3,
  recentSales: [
    {
      guid: "sale", cardName: "Bolt", setCode: null, collectorNumber: null, isFoil: false, condition: "NM",
      salePrice: 2, currency: "USD", salesChannel: null, soldAt: "2026-12-26T00:00:00.000Z",
    },
  ],
};

test("members see pricing work and money only with the matching permission", () => {
  assert.deepEqual(businessWorkflowForAccess(workflow, { canManagePricing: true, canViewCosts: true }), workflow);
  const hidden = businessWorkflowForAccess(workflow, { canManagePricing: false, canViewCosts: false });
  assert.equal(hidden.pricing, null);
  assert.deepEqual(hidden.bought, { intakeCount: 1, cardCount: 2, paidTotal: null });
  assert.deepEqual(hidden.previousSales, { cardCount: 1, total: null, profit: null });
  assert.equal(hidden.recentSales[0]?.salePrice, null);
  assert.equal(hidden.stockCardCount, 100);
  assert.equal(workflow.recentSales[0]?.salePrice, 2);
});

test("people who can't see sales get no sold cards, amounts or channels", () => {
  const overview = {
    sales: {
      cardCount: 4, total: 9, costOfSold: 3, profit: 6, costedCount: 4, currency: "USD",
      history: [{ day: "2026-12-26", cardCount: 4, revenue: 9 }],
    },
    salesChannels: [{ channel: null, revenue: 9, cardCount: 4, orderCount: 1 }],
    workflow,
  } as unknown as BusinessOverview;
  const hidden = businessOverviewWithoutSales(overview);
  assert.equal(hidden.areSalesHidden, true);
  assert.equal(hidden.sales.cardCount, 0);
  assert.equal(hidden.sales.total, null);
  assert.deepEqual(hidden.sales.history.map(({ cardCount, revenue }) => [cardCount, revenue]), [[0, null]]);
  assert.equal(hidden.salesChannels, undefined);
  assert.deepEqual(hidden.workflow?.recentSales, []);
  assert.equal(hidden.workflow?.sellThroughPercent, null);
  assert.equal(hidden.workflow?.stockCardCount, 100);
});

test("sell-through is the share of copies that left", () => {
  assert.equal(sellThroughPercent(1, 2), 33.3);
  assert.equal(sellThroughPercent(3, 0), 100);
  assert.equal(sellThroughPercent(0, 0), null);
});

const overview = {
  intake: { openLotCount: 2, openCardCount: 9, latestOpenLots: [] },
  picks: { openPickCount: 3, cardsToPick: 4, readyToCompleteCount: 1, latestOpenPicks: [] },
  reservations: { readyForPickup: 1, toPull: 2, beingPicked: 5, waiting: 6 },
  listingReadiness: { readyCardCount: 7, notReadyCardCount: 8, collections: [] },
} as unknown as BusinessOverview;

test("each stage counts only the work waiting in it", () => {
  assert.deepEqual(businessStageWork({ ...overview, workflow }, 10), {
    intake: 2,
    pricing: 6,
    listings: 21,
    orders: 6,
    reports: 0,
  });
  assert.deepEqual(businessStageWork(overview, 10), { intake: 2, pricing: 0, listings: 0, orders: 6, reports: 0 });
  const forMember = { ...overview, reservations: null, workflow: { ...workflow, pricing: null } };
  assert.equal(businessStageWork(forMember).pricing, 0);
  assert.equal(businessStageWork(forMember).orders, 3);
});

test("the next stage skips the ones a member can't open", () => {
  assert.equal(nextBusinessStage("intake"), "pricing");
  assert.equal(nextBusinessStage("pricing", ["intake", "pricing", "orders"]), "orders");
  assert.equal(nextBusinessStage(BUSINESS_STAGES[BUSINESS_STAGES.length - 1]!), null);
  assert.equal(nextBusinessStage("orders", ["intake", "orders"]), null);
});

test("the previous stage skips the ones a member can't open", () => {
  assert.equal(previousBusinessStage("pricing"), "intake");
  assert.equal(previousBusinessStage("orders", ["intake", "pricing", "orders"]), "pricing");
  assert.equal(previousBusinessStage("intake"), null);
});

test("a change needs something to compare with", () => {
  assert.equal(percentChange(15, 10), 50);
  assert.equal(percentChange(0, 10), -100);
  assert.equal(percentChange(4, 3), 33.3);
  assert.equal(percentChange(5, 0), null);
  assert.equal(percentChange(5, -2), null);
});
