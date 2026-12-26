import assert from "node:assert/strict";
import { test } from "node:test";
import {
  allExportAdapters,
  buildExportCsv,
  cardsWithoutTcgplayerId,
  cardsWithoutTcgplayerIdCount,
  cardsWithoutTcgplayerIdCsv,
  exportEntryKey,
  TCGPLAYER_ID_EXPORT_COLUMNS,
  type ExportContext,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";

const cardOf = (id: string, name: string, collectorNumber: string) =>
  ({ id, name, set: "twoe", setName: "Wilds of Eldraine, Tokens", collectorNumber, rarity: "Token", lang: "en" }) as unknown as PlayingCardWithDistance;

const copyOf = (card: PlayingCardWithDistance, isFoil: boolean) => ({ card, isFoil, condition: "NM" as const, language: "en" });

const matched = copyOf(cardOf("matched", "Food", "11"), false);
const unmatched = copyOf(cardOf("unmatched", 'Rat "Token"', "7"), true);

const ctx: ExportContext = {
  isMtg: true,
  fieldDefinitions: [],
  gameKey: "mtg",
  tcgplayerSkusByEntryKey: {
    [exportEntryKey({ ...matched, foilType: undefined, stamp: undefined })]: {
      productId: "1",
      variant: "Normal",
      skuId: "2",
      marketPrice: 1,
      product: null,
    },
  },
};

const skuAdapters = allExportAdapters.filter((adapter) => adapter.usesTcgplayerSkus);

test("every format with TCGplayer IDs names columns its export has", () => {
  assert.deepEqual(Object.keys(TCGPLAYER_ID_EXPORT_COLUMNS).sort(), skuAdapters.map((adapter) => adapter.key).sort());
  for (const adapter of skuAdapters) {
    const headers = adapter.headers(ctx);
    for (const header of Object.values(TCGPLAYER_ID_EXPORT_COLUMNS[adapter.key])) {
      assert.ok(headers.includes(header), `${adapter.key}: ${header}`);
    }
  }
});

for (const adapter of skuAdapters) {
  test(`${adapter.key}: lists only the cards without a TCGplayer ID, copies added up`, () => {
    const csv = buildExportCsv(adapter, [matched, unmatched, unmatched], ctx, true);
    const cards = cardsWithoutTcgplayerId(adapter, csv);
    assert.equal(cards.length, 1);
    assert.equal(cards[0].name, 'Rat "Token"');
    assert.equal(cards[0].setName, "Wilds of Eldraine, Tokens");
    assert.equal(cards[0].number, "7");
    assert.equal(cardsWithoutTcgplayerIdCount(cards), 2);
  });
}

test("formats without TCGplayer IDs never report missing ones", () => {
  const moxfield = allExportAdapters.find((adapter) => adapter.key === "moxfield")!;
  assert.deepEqual(cardsWithoutTcgplayerId(moxfield, buildExportCsv(moxfield, [unmatched], ctx, true)), []);
});

test("the downloadable list escapes names and set names", () => {
  const csv = cardsWithoutTcgplayerIdCsv([
    { name: 'Rat "Token"', setName: "Eldraine, Tokens", number: "7", condition: "Near Mint Foil", printing: "", quantity: 2 },
  ]);
  assert.equal(csv.split("\n")[1], '"Rat ""Token""","Eldraine, Tokens",7,Near Mint Foil,,2');
});
