import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildFieldDefinition,
  CARD_FIELD_CONDITIONS_MAX,
  DEFAULT_ORG_PRICING,
  EMPTY_CARD_FILTERS,
} from "@magic-vault/shared";
import { PgDialect } from "drizzle-orm/pg-core";
import { cardFieldConditionsSql } from "../src/lib/card-field-filter-sql";
import {
  cardFilterSql,
  cardFilterUsesCatalog,
  cardQueryFiltersByFields,
  cardSortKeySql,
  collectionCardFilterSql,
  isUnfilteredCardsQuery,
  parseCardsQuery,
} from "../src/routes/collections/cards-query";

const dialect = new PgDialect();

test("filters from clients that predate condition, language, finish and price get the defaults", () => {
  const query = parseCardsQuery({
    filters: JSON.stringify({ colors: ["U"], rarities: [], sets: [] }),
  });
  assert.deepEqual(query.filters.conditions, []);
  assert.deepEqual(query.filters.languages, []);
  assert.equal(query.filters.finish, "all");
  assert.equal(query.filters.minPrice, null);
  assert.equal(query.filters.maxPrice, null);
});

test("the default finish does not count as a filter", () => {
  assert.equal(
    isUnfilteredCardsQuery({ search: "", sort: null, grouped: false, filters: EMPTY_CARD_FILTERS }),
    true,
  );
  assert.equal(
    isUnfilteredCardsQuery({
      search: "",
      sort: null,
      grouped: false,
      filters: { ...EMPTY_CARD_FILTERS, finish: "foil" },
    }),
    false,
  );
});

test("every filter that reads catalog columns asks for the catalog join", () => {
  const fieldConditions = [{ id: "1", field: "type_line", operator: "contains", value: "Creature" }];
  const catalogFilters = [{ colors: ["U"] }, { rarities: ["rare"] }, { fieldConditions }, { search: "bolt" }, { sets: ["neo"] }];
  const usesCatalog = catalogFilters.map(({ search = "", ...filters }: Record<string, unknown> & { search?: string }) => {
    const query = parseCardsQuery({ search, filters: JSON.stringify({ ...EMPTY_CARD_FILTERS, ...filters }) });
    const { sql } = dialect.sqlToQuery(cardFilterSql(query, undefined, DEFAULT_ORG_PRICING, "mtg", [typeLine]));
    assert.equal(cardFilterUsesCatalog(query), /\bcat\./.test(sql), JSON.stringify(filters));
    return cardFilterUsesCatalog(query);
  });
  assert.deepEqual(usesCatalog, [true, true, true, true, false]);
});

test("condition, language, finish and price filters become SQL conditions", () => {
  const query = parseCardsQuery({
    filters: JSON.stringify({
      ...EMPTY_CARD_FILTERS,
      conditions: ["NM", "LP"],
      languages: ["ja"],
      finish: "nonfoil",
      minPrice: 1.5,
      maxPrice: 20,
    }),
  });
  const rendered = dialect.sqlToQuery(cardFilterSql(query, undefined, DEFAULT_ORG_PRICING));
  assert.match(rendered.sql, /cc\.condition = ANY/);
  assert.match(rendered.sql, /COALESCE\(cc\.language, cc\.card_lang/);
  assert.match(rendered.sql, /NOT cc\.is_foil/);
  assert.match(rendered.sql, />= \$\d+::float8/);
  assert.match(rendered.sql, /<= \$\d+::float8/);
  assert.ok(rendered.params.includes(1.5));
  assert.ok(rendered.params.includes(20));
});

test("a price filter without the org's pricing fails instead of being ignored", () => {
  const query = parseCardsQuery({
    filters: JSON.stringify({ ...EMPTY_CARD_FILTERS, minPrice: 2 }),
  });
  assert.throws(() => cardFilterSql(query));
});

test("a collection search passes its game key instead of looking it up per row", () => {
  const query = parseCardsQuery({ search: "bolt" });
  const rendered = dialect.sqlToQuery(
    collectionCardFilterSql(query, { gameKey: "mtg", pricing: DEFAULT_ORG_PRICING, fieldDefinitions: [] }),
  );
  assert.doesNotMatch(rendered.sql, /search_collection/);
  assert.ok(rendered.params.includes("mtg"));
  const lookedUp = dialect.sqlToQuery(cardFilterSql(query));
  assert.match(lookedUp.sql, /search_collection/);
});

const typeLine = buildFieldDefinition({ field: "type_line", label: "Type", type: "string", path: "type_line" });
const manaValue = buildFieldDefinition({ field: "cmc", label: "Mana value", type: "numeric", path: "cmc" });
const marketPrice = buildFieldDefinition({ field: "usd", label: "Price", type: "numeric", path: "prices.usd" });

test("clients that predate colour modes and property filters keep matching any colour", () => {
  const query = parseCardsQuery({ filters: JSON.stringify({ colors: ["G"] }) });
  assert.equal(query.filters.colorMatch, undefined);
  assert.equal(query.filters.fieldConditions, undefined);
  assert.match(dialect.sqlToQuery(cardFilterSql(query)).sql, /jsonb_exists_any/);
});

test("an exact colour match keeps only cards whose identity has no other colours", () => {
  const query = parseCardsQuery({ filters: JSON.stringify({ colors: ["G"], colorMatch: "exactly" }) });
  const rendered = dialect.sqlToQuery(cardFilterSql(query));
  assert.match(rendered.sql, /jsonb_exists_all/);
  assert.match(rendered.sql, /NOT EXISTS \(\s*SELECT 1 FROM jsonb_array_elements_text/);
});

test("a colour mode with no colours picked is not a filter", () => {
  const query = parseCardsQuery({ filters: JSON.stringify({ colors: [], colorMatch: "exactly" }) });
  assert.equal(query.filters.colorMatch, undefined);
  assert.equal(isUnfilteredCardsQuery(query), true);
});

test("property filters read the game's fields and drop unfinished, unknown and price conditions", () => {
  const query = parseCardsQuery({
    filters: JSON.stringify({
      fieldConditions: [
        { id: "a", field: "type_line", operator: "contains", value: "Creature" },
        { id: "b", field: "cmc", operator: "lte", value: 3 },
        { id: "c", field: "cmc", operator: "gt", value: "" },
        { id: "d", field: "missing", operator: "contains", value: "x" },
        { id: "e", field: "usd", operator: "gt", value: 5 },
      ],
    }),
  });
  assert.equal(query.filters.fieldConditions?.length, 4);
  assert.equal(cardQueryFiltersByFields(query), true);
  const rendered = dialect.sqlToQuery(
    cardFilterSql(query, undefined, null, "mtg", [typeLine, manaValue, marketPrice]),
  );
  assert.match(rendered.sql, /strpos\(lower\(btrim/);
  assert.match(rendered.sql, /<= \$\d+::float8/);
  assert.ok(rendered.params.includes("creature"));
  assert.ok(rendered.params.includes(3));
  assert.ok(!rendered.params.includes(5));
  assert.ok(!rendered.params.includes("x"));
});

test("an operator the field does not offer is ignored", () => {
  const query = parseCardsQuery({
    filters: JSON.stringify({ fieldConditions: [{ id: "a", field: "cmc", operator: "contains", value: "3" }] }),
  });
  assert.equal(cardFieldConditionsSql(query.filters.fieldConditions, [manaValue]), null);
});

test("too many property conditions fall back to no filters rather than an unbounded query", () => {
  const conditions = Array.from({ length: CARD_FIELD_CONDITIONS_MAX + 1 }, (_, index) => ({
    id: String(index),
    field: "cmc",
    operator: "gt",
    value: index,
  }));
  const query = parseCardsQuery({ filters: JSON.stringify({ fieldConditions: conditions }) });
  assert.equal(isUnfilteredCardsQuery(query), true);
});

test("a then-by sort adds a second key after the first", () => {
  const scope = { fieldDefinitions: [typeLine, manaValue], pricing: null };
  const rendered = dialect.sqlToQuery(cardSortKeySql("cmc-asc,type_line-desc", scope)!).sql;
  const manaValueAt = rendered.indexOf("ASC");
  const typeLineAt = rendered.indexOf("DESC");
  assert.ok(manaValueAt > 0 && typeLineAt > manaValueAt);
  assert.equal(
    dialect.sqlToQuery(cardSortKeySql("cmc-asc", scope)!).sql.includes("DESC"),
    false,
  );
  assert.equal(cardSortKeySql("$duplicates-desc,cmc-asc", scope), null);
});

test("the export filter reads the downloaded column, and old apps' hide downloaded still works", () => {
  const sqlFor = (filters: object) =>
    dialect.sqlToQuery(cardFilterSql(parseCardsQuery({ filters: JSON.stringify(filters) }))).sql;
  assert.match(sqlFor({ exportStatus: "exported" }), /(?<!NOT )cc\.is_downloaded/);
  assert.match(sqlFor({ exportStatus: "notExported" }), /NOT cc\.is_downloaded/);
  assert.match(sqlFor({ hideDownloaded: true }), /NOT cc\.is_downloaded/);
  assert.doesNotMatch(sqlFor({ hideDownloaded: false }), /is_downloaded/);
});
