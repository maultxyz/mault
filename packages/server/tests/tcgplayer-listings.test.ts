import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildTcgplayerHandListingItems,
  buildTcgplayerImportCsv,
  planTcgplayerSync,
  TCGPLAYER_IMPORT_HEADERS,
  tcgplayerListingsWithCardsListed,
  type TcgplayerListing,
} from "@magic-vault/shared";

const CARD_A = "11111111-1111-4111-8111-111111111111";
const CARD_B = "22222222-2222-4222-8222-222222222222";
const CARD_C = "33333333-3333-4333-8333-333333333333";

function listing(overrides: Partial<TcgplayerListing>): TcgplayerListing {
  return {
    object: "tcgplayer_listing",
    sku_id: "1001",
    product_id: "501",
    product_line: "Magic: The Gathering",
    set_name: "Neon Dynasty",
    product_name: "Card, the Great",
    number: "12",
    rarity: "Rare",
    condition: "Near Mint",
    quantity: 2,
    unlisted_quantity: 1,
    price: 4.5,
    market_price: 5,
    has_mixed_prices: false,
    card_ids: [CARD_A, CARD_B],
    unlisted_card_ids: [CARD_B],
    listed_card_ids: [CARD_A],
    sent_price: null,
    needs_price_update: false,
    ...overrides,
  };
}

test("listing new cards adds only unlisted copies and marks them", () => {
  const listings = [
    listing({}),
    listing({ sku_id: null, product_id: null, quantity: 3, unlisted_quantity: 3, card_ids: [CARD_C] }),
    listing({ sku_id: "1002", price: null }),
    listing({ sku_id: "1003", unlisted_quantity: 0, unlisted_card_ids: [], has_mixed_prices: true }),
  ];
  const plan = planTcgplayerSync(listings, "listAndPrice");
  assert.equal(plan.rows.length, 2);
  assert.equal(plan.newCopyCount, 1);
  assert.equal(plan.priceUpdateCount, 2);
  assert.equal(plan.unmatchedCopyCount, 3);
  assert.equal(plan.missingPriceCount, 1);
  assert.equal(plan.mixedPriceCount, 1);
  assert.deepEqual(plan.cardIdsToMarkListed, [CARD_B]);
  const [header, first, second] = buildTcgplayerImportCsv(plan, "listAndPrice").trim().split("\n");
  assert.equal(header, TCGPLAYER_IMPORT_HEADERS.join(","));
  assert.equal(first, '1001,Magic: The Gathering,Neon Dynasty,"Card, the Great",12,Rare,Near Mint,1,4.50');
  assert.equal(second.split(",").at(-2), "0");
});

test("hand listing items carry the copies to add and mark only when listing", () => {
  const listings = [listing({}), listing({ sku_id: "1002", price: null })];
  const [item, ...rest] = buildTcgplayerHandListingItems(planTcgplayerSync(listings, "listAndPrice"), "listAndPrice");
  assert.equal(rest.length, 0);
  assert.equal(item.skuId, "1001");
  assert.equal(item.quantityToAdd, 1);
  assert.deepEqual(item.cardIdsToMarkListed, [CARD_B]);
  assert.equal(item.status, "todo");
  const [priceOnlyItem] = buildTcgplayerHandListingItems(planTcgplayerSync(listings, "priceOnly"), "priceOnly");
  assert.equal(priceOnlyItem.quantityToAdd, 0);
  assert.deepEqual(priceOnlyItem.cardIdsToMarkListed, []);
});

test("cards marked listed leave the unlisted counts of stored listings", () => {
  const listings = [listing({ unlisted_quantity: 2, unlisted_card_ids: [CARD_A, CARD_B] }), listing({ sku_id: "1002" })];
  const [first, second] = tcgplayerListingsWithCardsListed(listings, [CARD_A]);
  assert.deepEqual(first.unlisted_card_ids, [CARD_B]);
  assert.equal(first.unlisted_quantity, 1);
  assert.equal(second, listings[1]);
});

test("price-only syncs never change quantities or mark cards", () => {
  const plan = planTcgplayerSync([listing({})], "priceOnly");
  assert.equal(plan.newCopyCount, 0);
  assert.deepEqual(plan.cardIdsToMarkListed, []);
  const row = buildTcgplayerImportCsv(plan, "priceOnly").trim().split("\n")[1];
  assert.equal(row.split(",").at(-2), "0");
  assert.equal(row.split(",").at(-1), "4.50");
});
