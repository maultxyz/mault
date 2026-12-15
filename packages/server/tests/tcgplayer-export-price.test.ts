import assert from "node:assert/strict";
import { test } from "node:test";
import {
  allExportAdapters,
  buildExportCsv,
  powertoolsCardmarketAdapter,
  sortswiftAdapter,
  tcgQuickShipAdapter,
  exportEntryKey,
  groupExportCards,
  tcgplayerAdapter,
  type ExportAdapter,
  type ExportContext,
  type ExportableCard,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";

const card = {
  id: "totally-lost-gtc",
  name: "Totally Lost",
  set: "gtc",
  setName: "Gatecrash",
  collectorNumber: "54",
  rarity: "common",
  price: 0.1,
  priceFoil: 0.5,
} as unknown as PlayingCardWithDistance;

const copy: ExportableCard = { card, isFoil: false, condition: "NM", language: "en" };

function exportedPrice(context: ExportContext): string {
  const [, row] = buildExportCsv(tcgplayerAdapter, [copy, copy], context, true).split("\n");
  return row.split(",").at(-1) ?? "";
}

test("the TCGplayer export lists at the sell price when one is known", () => {
  const key = exportEntryKey(groupExportCards([copy], "card-foil", false)[0]);
  const context: ExportContext = { isMtg: true, fieldDefinitions: [], gameKey: "mtg" };
  assert.equal(exportedPrice(context), "0.10");
  assert.equal(exportedPrice({ ...context, listingPricesByEntryKey: { [key]: 1.25 } }), "1.25");
});

function exportedRow(adapter: ExportAdapter, context: ExportContext): string[] {
  const [, row] = buildExportCsv(adapter, [copy], context, true).split("\n");
  return row.split(",");
}

test("listing formats put the sell price in their listing price column", () => {
  const key = exportEntryKey(groupExportCards([copy], "card-foil", false)[0]);
  const context: ExportContext = {
    isMtg: true,
    fieldDefinitions: [],
    gameKey: "mtg",
    listingPricesByEntryKey: { [key]: 1.25 },
  };
  assert.equal(exportedRow(tcgQuickShipAdapter, context)[6], "1.25");
  const sortswiftRow = exportedRow(sortswiftAdapter, context);
  assert.equal(sortswiftRow[8], "0.10");
  assert.equal(sortswiftRow[26], "1.25");
  assert.equal(sortswiftRow[27], "1.25");
  assert.equal(exportedRow(powertoolsCardmarketAdapter, context)[7], "1.25");
});

test("only marketplace listing formats declare a listing currency", () => {
  const listingFormats = Object.fromEntries(
    allExportAdapters
      .filter((adapter) => adapter.listingPriceCurrency)
      .map((adapter) => [adapter.key, adapter.listingPriceCurrency]),
  );
  assert.deepEqual(listingFormats, {
    tcgplayer: "USD",
    "tcg-quick-ship": "USD",
    sortswift: "USD",
    powertools: "EUR",
    "powertools-cardmarket": "EUR",
  });
});
