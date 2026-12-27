import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_ORG_PRICING, EMPTY_PUBLIC_CARD_FILTERS } from "@magic-vault/shared";
import { PgDialect } from "drizzle-orm/pg-core";
import { narrowedPublicCardFacetsSql, narrowsPublicCardFacets } from "../src/lib/public-card-browse";
import { summarizePublicCardFacetRows } from "../src/lib/public-card-facets";

test("public card facets: one grouped scan yields conditions, languages and finish counts", () => {
  const facets = summarizePublicCardFacetRows([
    { condition: "NM", language: "en", is_foil: false, count: 5 },
    { condition: "NM", language: "ja", is_foil: true, count: "2" },
    { condition: "LP", language: "en", is_foil: true, count: 8 },
  ]);
  assert.deepEqual(facets, {
    conditions: [
      { key: "LP", count: 8 },
      { key: "NM", count: 7 },
    ],
    languages: [
      { key: "en", count: 13 },
      { key: "ja", count: 2 },
    ],
    foilCount: 10,
    nonFoilCount: 5,
  });
});

test("public card facets: no cards means empty facets", () => {
  assert.deepEqual(summarizePublicCardFacetRows([]), {
    conditions: [],
    languages: [],
    foilCount: 0,
    nonFoilCount: 0,
  });
});

const request = {
  page: 1,
  pageSize: 48,
  sort: "newest" as const,
  search: "",
  gameKey: "mtg",
  filters: EMPTY_PUBLIC_CARD_FILTERS,
};

test("public card facets: only a search or a filter narrows the counts", () => {
  assert.equal(narrowsPublicCardFacets(request), false);
  assert.equal(narrowsPublicCardFacets({ ...request, search: "bolt" }), true);
  for (const filters of [
    { sets: ["blb"] },
    { finish: "foil" as const },
    { minPrice: 0 },
    { maxPrice: 5 },
  ]) {
    assert.equal(
      narrowsPublicCardFacets({ ...request, filters: { ...request.filters, ...filters } }),
      true,
    );
  }
});

test("public card facets: a facet ignores its own filter and follows the others", () => {
  const { sql: text } = new PgDialect().sqlToQuery(
    narrowedPublicCardFacetsSql(
      {
        orgId: "org-1",
        collectionIds: [1],
        storageLocationIds: [],
        inventoryOnly: true,
        hidesCardsReservedByOpenPicks: false,
        hidesCardsHeldByReservations: false,
        hidesPrivateCards: true,
        showsPrices: true,
        showsScans: true,
        readsCacheKey: null,
      },
      { ...request, filters: { ...request.filters, sets: ["blb"], rarities: ["rare"] } },
      DEFAULT_ORG_PRICING,
      null,
    ),
  );
  const countedBy = text
    .split("count(*)::int AS count")
    .slice(1)
    .map((part) => part.split("GROUP BY")[0]);
  assert.ok(countedBy.length > 1);
  assert.ok(countedBy.some((where) => !where.includes("matches_sets") && where.includes("matches_rarities")));
  assert.ok(countedBy.some((where) => where.includes("matches_sets") && !where.includes("matches_rarities")));
});
