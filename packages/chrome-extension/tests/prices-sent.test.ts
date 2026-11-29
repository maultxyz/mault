import assert from "node:assert/strict";
import { test } from "node:test";
import type { TcgplayerListing } from "@magic-vault/shared";
import { planTcgplayerSync, tcgplayerPricesSent } from "../../shared/src/tcgplayer-listings";
import {
  batchPricesSent,
  pricesSentForHandListingItem,
  pricesSentForHandListingItems,
} from "../src/lib/prices-sent";
import type { HandListing } from "../src/lib/interfaces";

function listing(overrides: Partial<TcgplayerListing>): TcgplayerListing {
  return {
    object: "tcgplayer_listing",
    sku_id: "1001",
    product_id: "501",
    product_line: "Magic",
    set_name: "Set",
    product_name: "Card",
    number: "12",
    rarity: "R",
    condition: "Near Mint",
    quantity: 2,
    unlisted_quantity: 1,
    price: 4.5,
    market_price: 5,
    has_mixed_prices: false,
    card_ids: ["a", "b"],
    unlisted_card_ids: ["b"],
    listed_card_ids: ["a"],
    sent_price: 4,
    needs_price_update: true,
    ...overrides,
  };
}

test("changed prices mode keeps only listed SKUs whose price changed and adds no copies", () => {
  const plan = planTcgplayerSync(
    [
      listing({ sku_id: "1" }),
      listing({ sku_id: "2", needs_price_update: false }),
      listing({ sku_id: "3", listed_card_ids: [], unlisted_card_ids: ["c"], card_ids: ["c"] }),
      listing({ sku_id: "4", price: null }),
    ],
    "changedPrices",
  );
  assert.deepEqual(plan.rows.map((row) => row.sku_id), ["1"]);
  assert.equal(plan.newCopyCount, 0);
  assert.deepEqual(plan.cardIdsToMarkListed, []);
  assert.deepEqual(tcgplayerPricesSent(plan, "changedPrices"), [{ card_ids: ["a"], price: 4.5 }]);
});

test("listing new cards records the price for listed and newly listed copies", () => {
  const plan = planTcgplayerSync([listing({})], "listAndPrice");
  assert.deepEqual(tcgplayerPricesSent(plan, "listAndPrice"), [{ card_ids: ["a", "b"], price: 4.5 }]);
});

test("hand listing prices line up with hand listing items, skipping rows without a SKU or price", () => {
  const plan = planTcgplayerSync(
    [listing({ sku_id: null }), listing({ sku_id: "1", price: 3 }), listing({ sku_id: "2", price: 7 })],
    "priceOnly",
  );
  const groups = pricesSentForHandListingItems(plan, "priceOnly");
  assert.deepEqual(groups, [
    { card_ids: ["a"], price: 3 },
    { card_ids: ["a"], price: 7 },
  ]);
  const handListing = { pricesSent: groups } as HandListing;
  assert.deepEqual(pricesSentForHandListingItem(handListing, 1), [{ card_ids: ["a"], price: 7 }]);
  assert.deepEqual(pricesSentForHandListingItem({} as HandListing, 0), []);
});

test("prices sent are split into request-sized batches", () => {
  const groups = Array.from({ length: 5 }, (_, index) => ({ card_ids: [`card-${index}`], price: index }));
  assert.deepEqual(
    batchPricesSent(groups, 2).map((batch) => batch.length),
    [2, 2, 1],
  );
  assert.deepEqual(batchPricesSent([], 2), []);
});
