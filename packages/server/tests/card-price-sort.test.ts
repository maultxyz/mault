import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardPriceSortCurrencyOf,
  cardPriceSortSource,
  cardPriceSourceSortField,
  cardPriceSourceSortOf,
  cardSortableFields,
  DEFAULT_ORG_PRICING,
  sortablePriceSources,
  type FieldMeta,
} from "@magic-vault/shared";
import { PgDialect } from "drizzle-orm/pg-core";
import { cardSortKeySql } from "../src/routes/collections/cards-query";

const LABELS = { USD: "Price (USD)", EUR: "Price (EUR)" };

function field(fieldName: string, path: string, label: string, type: FieldMeta["type"] = "numeric"): FieldMeta {
  return { field: fieldName, path, label, type, operators: [] };
}

test("every game price field collapses into one sort per currency, in place of the first price field", () => {
  const sortable = cardSortableFields(
    [
      field("name", "name", "Name", "string"),
      field("price_usd", "prices.usd", "Price (USD)"),
      field("priceFoil", "priceFoil", "Foil Price"),
      field("priceFoilEur", "priceFoilEur", "Price Foil (EUR)"),
      field("set", "set", "Set", "string"),
    ],
    "tcgplayer",
    LABELS,
  );
  assert.deepEqual(
    sortable.map((meta) => meta.field),
    ["name", "$price.usd", "$price.eur", "set"],
  );
});

test("a game without price fields still sorts by the org's own currency", () => {
  const sortable = cardSortableFields([field("name", "name", "Name", "string")], "cardmarket", LABELS);
  assert.deepEqual(sortable.map((meta) => meta.field), ["name", "$price.eur"]);
});

test("the price change sort follows the price sorts only when it has a label", () => {
  const fields = [field("name", "name", "Name", "string"), field("price_usd", "prices.usd", "Price (USD)"), field("set", "set", "Set", "string")];
  assert.deepEqual(
    cardSortableFields(fields, "tcgplayer", { ...LABELS, priceChange: "Price change" }).map((meta) => meta.field),
    ["name", "$price.usd", "$priceChange", "set"],
  );
  assert.ok(!cardSortableFields(fields, "tcgplayer", LABELS).some((meta) => meta.field === "$priceChange"));
});

test("the price change amount sort follows the percent sort only when it has a label", () => {
  const fields = [field("name", "name", "Name", "string"), field("price_usd", "prices.usd", "Price (USD)"), field("set", "set", "Set", "string")];
  assert.deepEqual(
    cardSortableFields(fields, "tcgplayer", {
      ...LABELS,
      priceChange: "Price change (%)",
      priceChangeAmount: "Price change (amount)",
    }).map((meta) => meta.field),
    ["name", "$price.usd", "$priceChange", "$priceChangeAmount", "set"],
  );
  assert.ok(!cardSortableFields(fields, "tcgplayer", LABELS).some((meta) => meta.field === "$priceChangeAmount"));
});

test("the duplicates sort comes last and only when it has a label", () => {
  const fields = [field("name", "name", "Name", "string"), field("price_usd", "prices.usd", "Price (USD)"), field("set", "set", "Set", "string")];
  assert.deepEqual(
    cardSortableFields(fields, "tcgplayer", { ...LABELS, duplicates: "Duplicates" }).map((meta) => meta.field),
    ["name", "$price.usd", "set", "$duplicates"],
  );
  assert.ok(!cardSortableFields(fields, "tcgplayer", LABELS).some((meta) => meta.field === "$duplicates"));
});

test("string price fields such as Yu-Gi-Oh's are replaced too", () => {
  const sortable = cardSortableFields(
    [field("card_prices_0_tcgplayer_price", "card_prices.0.tcgplayer_price", "Price (USD)", "string")],
    "tcgplayer",
    LABELS,
  );
  assert.deepEqual(sortable.map((meta) => meta.field), ["$price.usd"]);
});

test("each currency sorts by the org's source when it matches, else the default store", () => {
  assert.equal(cardPriceSortSource("USD", "cardkingdom"), "cardkingdom");
  assert.equal(cardPriceSortSource("USD", "cardmarket"), "tcgplayer");
  assert.equal(cardPriceSortSource("EUR", "tcgplayer"), "cardmarket");
  assert.equal(cardPriceSortCurrencyOf("$price.eur"), "EUR");
  assert.equal(cardPriceSortCurrencyOf("price_usd"), null);
});

test("the price change amount sort orders by current price minus scan price, cards without a scan price last", () => {
  const sortScope = { fieldDefinitions: [], pricing: DEFAULT_ORG_PRICING };
  const amountSort = cardSortKeySql("$priceChangeAmount-desc", sortScope);
  assert.ok(amountSort);
  const amountSql = new PgDialect().sqlToQuery(amountSort).sql.replace(/\s+/g, " ");
  assert.match(amountSql, /^\(CASE WHEN .+ > 0 THEN \(.+ - .+\) END\) DESC NULLS LAST$/);
  assert.doesNotMatch(amountSql, /\//);
  assert.equal(cardSortKeySql("$priceChangeAmount-asc", { fieldDefinitions: [], pricing: null }), null);
});

test("a grid can sort by any released source that prices its game, whatever the store's own source", () => {
  const flags = (...on: string[]) => (key: string) => on.includes(key);
  assert.deepEqual(sortablePriceSources("mtg", flags()), []);
  assert.deepEqual(sortablePriceSources("mtg", flags("priceSourceSorts")), ["tcgplayer", "cardmarket", "cardkingdom"]);
  assert.deepEqual(sortablePriceSources("mtg", flags("priceSourceSorts", "manapoolPrices")), ["tcgplayer", "cardmarket", "cardkingdom", "manapool"]);
  assert.deepEqual(sortablePriceSources("pokemon", flags("priceSourceSorts", "manapoolPrices")), ["tcgplayer", "cardmarket"]);
  const sortable = cardSortableFields([field("price_usd", "prices.usd", "Price (USD)")], "tcgplayer", {
    ...LABELS,
    priceSources: { manapool: "Mana Pool price" },
  });
  assert.deepEqual(sortable.map((sortField) => sortField.field), ["$price.usd", cardPriceSourceSortField("manapool")]);
  assert.equal(cardPriceSourceSortOf(cardPriceSourceSortField("cardkingdom")), "cardkingdom");
  assert.equal(cardPriceSourceSortOf("$priceSource.unknown"), null);
  const sortScope = { fieldDefinitions: [], pricing: DEFAULT_ORG_PRICING };
  const sourceSort = cardSortKeySql(`${cardPriceSourceSortField("manapool")}-desc`, sortScope);
  assert.ok(sourceSort);
  assert.match(new PgDialect().sqlToQuery(sourceSort).sql, /price_manapool/);
  assert.equal(cardSortKeySql(`${cardPriceSourceSortField("manapool")}-desc`, { fieldDefinitions: [], pricing: null }), null);
});
