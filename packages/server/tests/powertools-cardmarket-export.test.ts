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
  ]);
});

test("tcg powertools export: groups copies by finish and condition with Cardmarket codes", () => {
  const [, foilRow, regularRow] = exportRows([
    { card: totallyLost, isFoil: true, condition: "MP", language: "en" },
    { card: totallyLost, isFoil: false, condition: "NM", language: "en" },
    { card: totallyLost, isFoil: false, condition: "NM", language: "en" },
  ]);
  assert.deepEqual(foilRow, ["260009", "1", "Totally Lost", "Gatecrash", "GD", "English", "false", "0.48", "", "Foil", ""]);
  assert.deepEqual(regularRow, ["260009", "2", "Totally Lost", "Gatecrash", "NM", "English", "false", "0.12", "", "Regular", ""]);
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

test("tcg powertools export: offered for Magic but not for Pokemon, which keeps its own Powertools export", () => {
  assert.equal(supportsGame(powertoolsCardmarketAdapter, "mtg"), true);
  assert.equal(supportsGame(powertoolsCardmarketAdapter, "pokemon"), false);
});
