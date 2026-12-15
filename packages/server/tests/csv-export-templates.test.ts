import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildExportCsv,
  buildFieldDefinition,
  collectionCsvExportRequestSchema,
  csvExportTemplateFields,
  csvExportTemplateInputSchema,
  customExportAdapter,
  customExportFormatKey,
  customExportTemplateGuid,
  type ExportContext,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import { hasOnlyTemplateFields } from "../src/lib/csv-export-templates";

const TEMPLATE_GUID = "0b8c7f0e-4a3e-4d6b-9a51-6f2d1c3e8a90";

const fieldDefinitions = [
  buildFieldDefinition({ field: "artist", label: "Artist", type: "string", path: "artist" }),
  buildFieldDefinition({ field: "priceUsd", label: "Price (USD)", type: "numeric", path: "prices.usd" }),
];

const card = {
  id: "abc-123",
  name: "Lightning Bolt",
  set: "lea",
  setName: "Limited Edition Alpha",
  collectorNumber: "161",
  rarity: "common",
  artist: "Christopher Rush",
  price: 1,
  priceFoil: null,
} as unknown as PlayingCardWithDistance;

const ctx: ExportContext = { isMtg: true, fieldDefinitions, gameKey: "mtg" };

function exportRows(columns: Parameters<typeof customExportAdapter>[0]["columns"], copies = 1): string[] {
  const adapter = customExportAdapter({ guid: TEMPLATE_GUID, name: "My Shop", gameKey: "mtg", columns });
  const cards = Array.from({ length: copies }, () => ({
    card,
    isFoil: false,
    condition: "LP" as const,
    language: "de",
  }));
  return buildExportCsv(adapter, cards, ctx, true).split("\n");
}

test("custom export: columns follow the template order, with custom and default headers", () => {
  const [headers, row] = exportRows([
    { source: "field", key: "artist", header: null },
    { source: "copy", key: "name", header: "Title" },
    { source: "copy", key: "quantity", header: "  " },
    { source: "copy", key: "condition", header: null },
    { source: "copy", key: "language", header: null },
    { source: "copy", key: "setCode", header: null },
  ], 2);
  assert.equal(headers, "Artist,Title,Quantity,Condition,Language,Set");
  assert.equal(row, "Christopher Rush,Lightning Bolt,2,Lightly Played,German,LEA");
});

test("custom export: values with commas or quotes are escaped", () => {
  const [, row] = exportRows([{ source: "copy", key: "setName", header: "Set, name" }]);
  const [headers] = exportRows([{ source: "copy", key: "setName", header: "Set, name" }]);
  assert.equal(headers, '"Set, name"');
  assert.equal(row, "Limited Edition Alpha");
});

test("custom export: a game price field never exports its raw value", () => {
  const [, row] = exportRows([{ source: "field", key: "priceUsd", header: null }]);
  assert.equal(row, "");
});

test("custom export: the adapter only offers itself for the template's game", () => {
  const adapter = customExportAdapter({ guid: TEMPLATE_GUID, name: "My Shop!", gameKey: "mtg", columns: [] });
  assert.deepEqual(adapter.games, ["mtg"]);
  assert.equal(adapter.key, customExportFormatKey(TEMPLATE_GUID));
  assert.equal(adapter.filenameSlug, "my-shop");
});

test("custom export: export requests accept template formats and refuse malformed ones", () => {
  const request = { combineDuplicates: true, scanIds: [] };
  assert.equal(customExportTemplateGuid(customExportFormatKey(TEMPLATE_GUID)), TEMPLATE_GUID);
  assert.equal(customExportTemplateGuid("custom:not-a-guid"), null);
  assert.ok(collectionCsvExportRequestSchema.safeParse({ ...request, format: customExportFormatKey(TEMPLATE_GUID) }).success);
  assert.ok(!collectionCsvExportRequestSchema.safeParse({ ...request, format: "custom:nope" }).success);
  assert.ok(collectionCsvExportRequestSchema.safeParse({ ...request, format: "csv" }).success);
});

test("custom export: templates refuse unknown copy columns and game price fields", () => {
  const input = { name: "Shop", gameGuid: TEMPLATE_GUID };
  assert.ok(!csvExportTemplateInputSchema.safeParse({ ...input, columns: [{ source: "copy", key: "secret", header: null }] }).success);
  assert.ok(!csvExportTemplateInputSchema.safeParse({ ...input, columns: [] }).success);
  assert.ok(csvExportTemplateInputSchema.safeParse({ ...input, columns: [{ source: "copy", key: "price", header: null }] }).success);
  assert.deepEqual(csvExportTemplateFields(fieldDefinitions).map((field) => field.field), ["artist"]);
  assert.ok(hasOnlyTemplateFields([{ source: "field", key: "artist", header: null }], fieldDefinitions));
  assert.ok(!hasOnlyTemplateFields([{ source: "field", key: "priceUsd", header: null }], fieldDefinitions));
  assert.ok(!hasOnlyTemplateFields([{ source: "field", key: "missing", header: null }], fieldDefinitions));
});
