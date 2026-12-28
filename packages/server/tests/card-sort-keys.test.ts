import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CARD_DUPLICATES_SORT_FIELD,
  DEFAULT_CARD_SORT,
  cardFiltersForRequest,
  countActiveAdvancedCardFilters,
  countActiveBasicCardFilters,
  countActiveCardFilters,
  hasActiveAdvancedCardFilters,
  EMPTY_CARD_FILTERS,
  joinCardSortKeys,
  nextCardSortKeyForField,
  nextThenCardSortKeyForField,
  offersThenCardSort,
  primaryCardSortKey,
  thenCardSortKey,
} from "@magic-vault/shared";

test("compound sort keys split into a primary and a then key", () => {
  assert.equal(primaryCardSortKey("name-asc,cmc-desc"), "name-asc");
  assert.equal(thenCardSortKey("name-asc,cmc-desc"), "cmc-desc");
  assert.equal(primaryCardSortKey(DEFAULT_CARD_SORT), null);
  assert.equal(primaryCardSortKey(null), null);
});

test("joining drops a then key that repeats the primary field or involves duplicates", () => {
  assert.equal(joinCardSortKeys("name-asc", "cmc-desc"), "name-asc,cmc-desc");
  assert.equal(joinCardSortKeys("name-asc", "name-desc"), "name-asc");
  assert.equal(joinCardSortKeys(`${CARD_DUPLICATES_SORT_FIELD}-desc`, "name-asc"), `${CARD_DUPLICATES_SORT_FIELD}-desc`);
  assert.equal(joinCardSortKeys(null, "name-asc"), DEFAULT_CARD_SORT);
});

test("cycling the primary sort keeps the then key until the primary is cleared", () => {
  assert.equal(nextCardSortKeyForField("name-asc,cmc-desc", "name"), "name-desc,cmc-desc");
  assert.equal(nextCardSortKeyForField("name-desc,cmc-desc", "name"), DEFAULT_CARD_SORT);
  assert.equal(nextCardSortKeyForField("name-asc,cmc-desc", "cmc"), "cmc-asc");
});

test("cycling the then sort goes ascending, descending, then off", () => {
  assert.equal(nextThenCardSortKeyForField("name-asc", "cmc"), "name-asc,cmc-asc");
  assert.equal(nextThenCardSortKeyForField("name-asc,cmc-asc", "cmc"), "name-asc,cmc-desc");
  assert.equal(nextThenCardSortKeyForField("name-asc,cmc-desc", "cmc"), "name-asc");
  assert.equal(offersThenCardSort("name-asc"), true);
  assert.equal(offersThenCardSort(null), false);
  assert.equal(offersThenCardSort(`${CARD_DUPLICATES_SORT_FIELD}-desc`), false);
});

test("advanced filters are counted apart from the basic ones", () => {
  const filters = { ...EMPTY_CARD_FILTERS, colors: ["G"], sets: ["dmu"], conditions: ["NM"], needsAttention: true };
  assert.equal(countActiveBasicCardFilters(filters), 2);
  assert.equal(countActiveAdvancedCardFilters(filters), 2);
  assert.equal(countActiveCardFilters(filters), 4);
  assert.equal(hasActiveAdvancedCardFilters({ ...EMPTY_CARD_FILTERS, colors: ["G"] }), false);
  assert.equal(hasActiveAdvancedCardFilters({ ...EMPTY_CARD_FILTERS, colors: ["G"], colorMatch: "exactly" }), true);
});

test("requests drop the default colour mode and unfinished property filters", () => {
  const filters = {
    ...EMPTY_CARD_FILTERS,
    colors: ["G"],
    colorMatch: "any" as const,
    fieldConditions: [
      { id: "a", field: "type_line", operator: "contains" as const, value: "Elf" },
      { id: "b", field: "type_line", operator: "contains" as const, value: "" },
    ],
  };
  const request = cardFiltersForRequest(filters);
  assert.equal(request.colorMatch, undefined);
  assert.deepEqual(request.fieldConditions?.map((condition) => condition.id), ["a"]);
  assert.equal(countActiveCardFilters(filters), 2);
  assert.equal(cardFiltersForRequest({ ...filters, colors: [], colorMatch: "exactly" }).colorMatch, undefined);
});
