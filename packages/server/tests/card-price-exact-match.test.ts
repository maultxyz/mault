import assert from "node:assert/strict";
import { test } from "node:test";
import { cardPriceAtScanFor, cardPriceFor, type PlayingCard } from "@magic-vault/shared";
import { PgDialect } from "drizzle-orm/pg-core";
import { withoutSavedPrices } from "../src/lib/card-search/card-prices";
import { joinedScannedCardPriceSql } from "../src/lib/card-price-sql";
import { CC_ALIAS_SQL_COLUMNS } from "../src/lib/constants/card-prices";
import { toApiScannedCard } from "../src/lib/public-api/cards";
import type { PublicApiCardRow } from "../src/lib/interfaces/public-api";

const card = {
  price: 1,
  priceFoil: 5,
  mainFoilTypes: ["Traditional"],
  finishPrices: { Surge: { priceFoil: 9 } },
  hasSeveralFoilTypes: true,
  stampPrices: { Staff: { price: 40 } },
} as unknown as PlayingCard;

test("only a price of the copy's own finish and stamp is used", () => {
  const priceOf = (finish: Parameters<typeof cardPriceFor>[1]) => cardPriceFor(card, finish, "tcgplayer");
  assert.equal(priceOf({ isFoil: false }), 1);
  assert.equal(priceOf({ isFoil: true, foilType: "Traditional" }), 5);
  assert.equal(priceOf({ isFoil: true, foilType: "Surge" }), 9);
  assert.equal(priceOf({ isFoil: true, foilType: "Etched" }), null);
  assert.equal(priceOf({ isFoil: true }), null);
  assert.equal(priceOf({ isFoil: false, stamp: "Staff" }), 40);
  assert.equal(priceOf({ isFoil: true, foilType: "Traditional", stamp: "Staff" }), null);
  assert.equal(priceOf({ isFoil: false, stamp: "Judge" }), null);
  assert.equal(cardPriceFor({ price: 1 }, { isFoil: true }, "tcgplayer"), null);
  assert.equal(cardPriceFor({ priceFoil: 5 }, { isFoil: false }, "tcgplayer"), null);
});

test("prices saved at scan never become the current price", () => {
  const current = { ...withoutSavedPrices(card), pricesAtScan: { price: 1 } } as PlayingCard;
  assert.equal(cardPriceFor(current, { isFoil: false }, "tcgplayer"), null);
  assert.equal(cardPriceAtScanFor(current, { isFoil: false }, "tcgplayer"), 1);
  const pricing = { source: "tcgplayer" } as Parameters<typeof joinedScannedCardPriceSql>[0];
  const query = new PgDialect().sqlToQuery(joinedScannedCardPriceSql(pricing, CC_ALIAS_SQL_COLUMNS, "cp"));
  assert.doesNotMatch(query.sql, /saved_price/);
});

test("the public API prices a copy's own finish and leaves an unmatched one empty", () => {
  const row = {
    is_foil: true, foil_type: "Etched", stamp: null, condition: "NM", game: "mtg", lang: "en",
    price_usd: 1, price_usd_foil: 5, price_eur: null, price_eur_foil: null,
    tcgplayer_product_id: null, saved_price_details: {}, stored_price_details: { mainFoilTypes: ["Traditional"], hasSeveralFoilTypes: true },
  } as unknown as PublicApiCardRow;
  assert.equal(toApiScannedCard(row, "org-1").prices.usd_foil, null);
  assert.equal(toApiScannedCard({ ...row, foil_type: "Traditional" }, "org-1").prices.usd_foil, "5.00");
});
