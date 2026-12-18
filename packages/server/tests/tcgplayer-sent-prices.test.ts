import assert from "node:assert/strict";
import { test } from "node:test";
import { drizzle } from "drizzle-orm/pg-proxy";
import type { Transaction } from "../src/db";
import * as schema from "../src/db/schema";
import type { TcgplayerListingDraft } from "../src/lib/interfaces/tcgplayer-listings";
import {
  addCopyToTcgplayerListing,
  finishTcgplayerListing,
  recordTcgplayerPricesSent,
} from "../src/lib/tcgplayer-listings";

const CARD_A = "11111111-1111-4111-8111-111111111111";
const CARD_B = "22222222-2222-4222-8222-222222222222";
const CARD_C = "33333333-3333-4333-8333-333333333333";

function draft(): TcgplayerListingDraft {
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
    quantity: 0,
    unlisted_quantity: 0,
    price: null,
    market_price: null,
    has_mixed_prices: false,
    card_ids: [],
    unlisted_card_ids: [],
    listed_card_ids: [],
    sent_price: null,
    needs_price_update: false,
    prices: new Set<number>(),
    listedSentPrices: new Set<number | null>(),
  };
}

test("a listed copy priced as last sent needs no update and reports its sent price", () => {
  const listing = draft();
  addCopyToTcgplayerListing(listing, { scanId: CARD_A, isListed: true, price: 4.5, sentPrice: 4.5 });
  addCopyToTcgplayerListing(listing, { scanId: CARD_B, isListed: false, price: 4.5, sentPrice: null });
  const finished = finishTcgplayerListing(listing);
  assert.deepEqual(finished.listed_card_ids, [CARD_A]);
  assert.deepEqual(finished.unlisted_card_ids, [CARD_B]);
  assert.equal(finished.sent_price, 4.5);
  assert.equal(finished.needs_price_update, false);
  assert.equal("listedSentPrices" in finished, false);
});

test("a listed copy without a recorded sent price needs an update", () => {
  const listing = draft();
  addCopyToTcgplayerListing(listing, { scanId: CARD_A, isListed: true, price: 4.5, sentPrice: null });
  const finished = finishTcgplayerListing(listing);
  assert.equal(finished.needs_price_update, true);
  assert.equal(finished.sent_price, null);
});

test("a changed price needs an update while sub-cent differences do not", () => {
  const changed = draft();
  addCopyToTcgplayerListing(changed, { scanId: CARD_A, isListed: true, price: 5, sentPrice: 4.5 });
  assert.equal(finishTcgplayerListing(changed).needs_price_update, true);
  const rounding = draft();
  addCopyToTcgplayerListing(rounding, { scanId: CARD_A, isListed: true, price: 4.501, sentPrice: 4.5 });
  assert.equal(finishTcgplayerListing(rounding).needs_price_update, false);
});

test("listed copies sent at different prices report no single sent price", () => {
  const listing = draft();
  addCopyToTcgplayerListing(listing, { scanId: CARD_A, isListed: true, price: 4.5, sentPrice: 4.5 });
  addCopyToTcgplayerListing(listing, { scanId: CARD_C, isListed: true, price: 4.5, sentPrice: 4 });
  const finished = finishTcgplayerListing(listing);
  assert.equal(finished.sent_price, null);
  assert.equal(finished.needs_price_update, true);
});

test("copies of one SKU priced differently settle once the highest price was sent", () => {
  const listing = draft();
  addCopyToTcgplayerListing(listing, { scanId: CARD_A, isListed: true, price: 5, sentPrice: 5 });
  addCopyToTcgplayerListing(listing, { scanId: CARD_C, isListed: true, price: 4, sentPrice: 5 });
  const finished = finishTcgplayerListing(listing);
  assert.equal(finished.price, 5);
  assert.equal(finished.needs_price_update, false);
});

test("an unlisted copy never asks for a price update", () => {
  const listing = draft();
  addCopyToTcgplayerListing(listing, { scanId: CARD_B, isListed: false, price: 4.5, sentPrice: null });
  assert.equal(finishTcgplayerListing(listing).needs_price_update, false);
});

test("recording sent prices only updates copies in the API key's organization", async () => {
  const queries: { sql: string; params: unknown[] }[] = [];
  const database = drizzle(
    async (query, params) => {
      queries.push({ sql: query, params });
      return { rows: [] };
    },
    { schema },
  );
  const result = await recordTcgplayerPricesSent(
    database as unknown as Transaction,
    "org-1",
    [
      { card_ids: [CARD_A], price: 4.5 },
      { card_ids: [CARD_B, CARD_C], price: 2 },
    ],
  );
  const updates = queries.filter((query) => query.sql.startsWith("update"));
  assert.equal(updates.length, 1);
  const [update] = updates;
  assert.match(update.sql, /"marketplace_sent_prices" = \("collection_cards"\."marketplace_sent_prices" \|\| jsonb_build_object\(\$\d+::text, sent\.price\)\)/);
  assert.match(update.sql, /"collection_cards"\."org_id" = \$\d+/);
  assert.ok(update.params.includes("org-1"));
  const sentPrices = JSON.parse(String(update.params.find((param) => String(param).startsWith("[")))) as { guid: string; price: number }[];
  assert.deepEqual(sentPrices, [
    { guid: CARD_A, price: 4.5 },
    { guid: CARD_B, price: 2 },
    { guid: CARD_C, price: 2 },
  ]);
  assert.deepEqual(result, { updated: 0, collectionGuids: [] });
});
