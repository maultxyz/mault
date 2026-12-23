import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildFieldDefinition,
  cardFieldFacetFields,
  cardFieldFacetKind,
  completeCardFieldConditions,
  isCardFieldFacetActive,
  readCardFieldFacet,
  withCardFieldFacet,
  type FieldMeta,
} from "@magic-vault/shared";

function field(definition: Partial<FieldMeta> & Pick<FieldMeta, "field" | "type">): FieldMeta {
  return buildFieldDefinition({ path: definition.field, label: definition.field, ...definition } as FieldMeta);
}

const manaValue = field({ field: "cmc", type: "numeric" });
const typeLine = field({ field: "type_line", type: "string" });
const layout = field({ field: "layout", type: "enum", options: [{ value: "split", label: "Split" }, { value: "flip", label: "Flip" }] });
const colorIdentity = field({ field: "color_identity", type: "set", options: [{ value: "G", label: "Green" }, { value: "U", label: "Blue" }] });
const reserved = field({ field: "reserved", type: "boolean" });
const released = field({ field: "released_at", type: "date" });
const stage = field({ field: "stage", type: "enum" });

test("each field type gets a plain control", () => {
  assert.equal(cardFieldFacetKind(manaValue), "range");
  assert.equal(cardFieldFacetKind(released), "range");
  assert.equal(cardFieldFacetKind(typeLine), "text");
  assert.equal(cardFieldFacetKind(stage), "text");
  assert.equal(cardFieldFacetKind(layout), "options");
  assert.equal(cardFieldFacetKind(colorIdentity), "options");
  assert.equal(cardFieldFacetKind(reserved), "yesNo");
});

test("facet fields leave out fields the built-in filters cover and sort by label", () => {
  const fields = cardFieldFacetFields([typeLine, field({ field: "rarity", type: "enum" }), manaValue, field({ field: "name", type: "string" })]);
  assert.deepEqual(fields.map((meta) => meta.field), ["cmc", "type_line"]);
});

test("a numeric range writes gte and lte conditions and reads them back", () => {
  const conditions = withCardFieldFacet([], manaValue, { kind: "range", min: "2", max: "4" });
  assert.deepEqual(
    conditions.map(({ operator, value }) => [operator, value]),
    [["gte", 2], ["lte", 4]],
  );
  assert.deepEqual(readCardFieldFacet(conditions, manaValue), { kind: "range", min: "2", max: "4" });
  assert.equal(completeCardFieldConditions(conditions).length, 2);
  const openEnded = withCardFieldFacet(conditions, manaValue, { kind: "range", min: null, max: "3" });
  assert.deepEqual(openEnded.map(({ operator }) => operator), ["lte"]);
  assert.deepEqual(withCardFieldFacet(conditions, manaValue, { kind: "range", min: "x", max: null }), []);
});

test("options use is any of for enums and contains any or all for sets", () => {
  const enumConditions = withCardFieldFacet([], layout, { kind: "options", values: ["split"], matchesAll: true });
  assert.deepEqual(enumConditions.map(({ operator }) => operator), ["in"]);
  const anyColor = withCardFieldFacet([], colorIdentity, { kind: "options", values: ["G", "U"], matchesAll: false });
  assert.equal(anyColor[0]?.operator, "contains_any");
  const allColors = withCardFieldFacet([], colorIdentity, { kind: "options", values: ["G", "U"], matchesAll: true });
  assert.equal(allColors[0]?.operator, "contains_all");
  assert.deepEqual(readCardFieldFacet(allColors, colorIdentity), { kind: "options", values: ["G", "U"], matchesAll: true });
  assert.deepEqual(withCardFieldFacet(allColors, colorIdentity, { kind: "options", values: [], matchesAll: true }), []);
});

test("text, yes or no and other fields round trip without touching other fields", () => {
  const withType = withCardFieldFacet([], typeLine, { kind: "text", text: "  Elf " });
  assert.deepEqual(withType.map(({ operator, value }) => [operator, value]), [["contains", "Elf"]]);
  const withStage = withCardFieldFacet(withType, stage, { kind: "text", text: "Basic" });
  assert.deepEqual(withStage.map(({ field: key, operator }) => [key, operator]), [["type_line", "contains"], ["stage", "equals"]]);
  const withReserved = withCardFieldFacet(withStage, reserved, { kind: "yesNo", value: "true" });
  assert.deepEqual(readCardFieldFacet(withReserved, reserved), { kind: "yesNo", value: "true" });
  assert.deepEqual(readCardFieldFacet(withReserved, typeLine), { kind: "text", text: "Elf" });
  assert.equal(isCardFieldFacetActive(readCardFieldFacet(withReserved, manaValue)), false);
  assert.equal(isCardFieldFacetActive(readCardFieldFacet(withReserved, stage)), true);
});
