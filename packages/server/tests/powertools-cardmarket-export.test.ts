import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildExportCsv,
  powertoolsCardmarketAdapter,
  supportsGame,
  type ExportContext,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";

const context: ExportContext = { isMtg: true, fieldDefinitions: [], gameKey: "mtg" };

const totallyLost = {
  id: "totally-lost-gtc",
  name: "Totally Lost",
  set: "gtc",
  setName: "Gatecrash",
  collectorNumber: "54",
  rarity: "common",
  price: 0.1,
  priceFoil: 0.5,
  priceEur: 0.12,
  priceEurFoil: 0.48,
  raw: { cardmarket_id: 260009 },
} as unknown as PlayingCardWithDistance;

function exportRows(cards: Parameters<typeof buildExportCsv>[1]): string[][] {
  return buildExportCsv(powertoolsCardmarketAdapter, cards, context, true)
    .split("\n")
    .map((line) => line.split(","));
}

test("tcg powertools export: writes the documented header", () => {
  const [header] = exportRows([]);
  assert.deepEqual(header, [
    "cardmarketId",
    "quantity",
    "name",
    "set",
    "condition",
    "language",
    "isSigned",
    "price",
    "comment",
    "finishType",
    "buyPrice",
    "location",
  ]);
});

test("tcg powertools export: groups copies by finish and condition with Cardmarket codes", () => {
  const [, foilRow, regularRow] = exportRows([
    { card: totallyLost, isFoil: true, condition: "MP", language: "en" },
    { card: totallyLost, isFoil: false, condition: "NM", language: "en" },
    { card: totallyLost, isFoil: false, condition: "NM", language: "en" },
  ]);
  assert.deepEqual(foilRow, ["260009", "1", "Totally Lost", "Gatecrash", "GD", "English", "false", "0.48", "", "Foil", "", ""]);
  assert.deepEqual(regularRow, ["260009", "2", "Totally Lost", "Gatecrash", "NM", "English", "false", "0.12", "", "Regular", "", ""]);
});

test("tcg powertools export: prefers the priced Cardmarket product id", () => {
  const card = {
    ...totallyLost,
    cardmarketPrice: { productId: 111, low: null, trend: 0.1, avg: null, avg7: null, avg30: null },
  } as PlayingCardWithDistance;
  const [, row] = exportRows([{ card, isFoil: false, condition: "NM", language: "de" }]);
  assert.equal(row[0], "111");
  assert.equal(row[5], "German");
});

const kiste = { guid: "kiste-guid", name: "Kiste 2", position: 1, batchSize: 50 };

const locationOf = (position: number) => ({ ...kiste, position });

function locationColumn(cards: Parameters<typeof buildExportCsv>[1]): string[] {
  return exportRows(cards)
    .slice(1)
    .map((row) => row[row.length - 1]);
}

test("tcg powertools export: writes the storage location name and stack in the location column", () => {
  assert.deepEqual(
    locationColumn([
      { card: totallyLost, isFoil: false, condition: "NM", language: "en", storageLocation: locationOf(1) },
      { card: totallyLost, isFoil: false, condition: "NM", language: "en", storageLocation: locationOf(51) },
    ]),
    ["Kiste 2 #1", "Kiste 2 #2"],
  );
});

test("tcg powertools export: keeps copies from different stacks in separate rows", () => {
  const rows = exportRows([
    { card: totallyLost, isFoil: false, condition: "NM", language: "en", storageLocation: locationOf(3) },
    { card: totallyLost, isFoil: false, condition: "NM", language: "en", storageLocation: locationOf(40) },
    { card: totallyLost, isFoil: false, condition: "NM", language: "en", storageLocation: locationOf(60) },
  ]).slice(1);
  assert.deepEqual(
    rows.map((row) => [row[1], row[row.length - 1]]),
    [["2", "Kiste 2 #1"], ["1", "Kiste 2 #2"]],
  );
});

test("tcg powertools export: location is just the name without a stack size, empty without a location", () => {
  assert.deepEqual(
    locationColumn([
      { card: totallyLost, isFoil: false, condition: "NM", language: "en", storageLocation: { ...kiste, batchSize: null } },
      { card: totallyLost, isFoil: true, condition: "NM", language: "en" },
    ]),
    ["Kiste 2", ""],
  );
});

test("tcg powertools export: offered for Magic but not for Pokemon, which keeps its own Powertools export", () => {
  assert.equal(supportsGame(powertoolsCardmarketAdapter, "mtg"), true);
  assert.equal(supportsGame(powertoolsCardmarketAdapter, "pokemon"), false);
});

test("tcg powertools export: writes the Cardmarket grade of each copy as it is", () => {
  const rows = exportRows([
    { card: totallyLost, isFoil: false, condition: "MP", cardmarketCondition: "LP", language: "en" },
    { card: totallyLost, isFoil: false, condition: "MP", cardmarketCondition: "GD", language: "en" },
    { card: totallyLost, isFoil: false, condition: "NM", cardmarketCondition: "MT", language: "en" },
  ]);
  assert.deepEqual(
    rows.slice(1).map((row) => [row[1], row[4]]),
    [
      ["1", "LP"],
      ["1", "GD"],
      ["1", "MT"],
    ],
  );
});

test("tcg powertools export: copies without a Cardmarket grade keep the converted US grade", () => {
  const rows = exportRows(
    (["NM", "LP", "MP", "HP", "DMG"] as const).map((condition) => ({
      card: totallyLost,
      isFoil: false,
      condition,
      language: "en",
    })),
  );
  assert.deepEqual(
    rows.slice(1).map((row) => row[4]),
    ["NM", "EX", "GD", "PL", "PO"],
  );
});
