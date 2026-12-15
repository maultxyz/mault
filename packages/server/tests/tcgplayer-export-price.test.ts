import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildExportCsv,
  exportEntryKey,
  groupExportCards,
  tcgplayerAdapter,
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
