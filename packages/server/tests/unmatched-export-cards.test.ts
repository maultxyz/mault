import assert from "node:assert/strict";
import { test } from "node:test";
import { Hono } from "hono";
import {
  allExportAdapters,
  exportEntryKey,
  unmatchedExportCardCount,
  unmatchedExportCards,
  unmatchedExportCardsCsv,
  type ExportContext,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import { cardExportResponse } from "../src/lib/card-export";

const MATCHED_FORMATS = {
  tcgplayer: "tcgplayer",
  sortswift: "tcgplayer",
  "tcg-quick-ship": "tcgplayer",
  cardkingdom: "cardkingdom",
  powertools: "cardmarket",
  "powertools-cardmarket": "cardmarket",
};

const cardOf = (id: string, name: string, details: object = {}) =>
  ({ id, name, set: "twoe", setName: "Eldraine, Tokens", collectorNumber: "7", rarity: "Token", lang: "en", ...details }) as unknown as PlayingCardWithDistance;

const copyOf = (card: PlayingCardWithDistance, isFoil = false) => ({ card, isFoil, condition: "NM" as const, language: "en" });

const matched = copyOf(
  cardOf("matched", "Food", {
    cardKingdomPrice: { productId: 5, retail: 1, buylist: null, inStock: 1, url: null },
    raw: { cardmarket_id: 6, pricing: { cardmarket: { idProduct: 7 } } },
  }),
);
const unmatched = copyOf(cardOf("unmatched", "Rat"), true);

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

const adapterOf = (key: string) => allExportAdapters.find((adapter) => adapter.key === key)!;

test("exactly the formats bound to a marketplace's products are checked", () => {
  assert.deepEqual(
    Object.fromEntries(allExportAdapters.flatMap(({ key, productMatch }) => (productMatch ? [[key, productMatch.source]] : []))),
    MATCHED_FORMATS,
  );
});

for (const key of Object.keys(MATCHED_FORMATS)) {
  test(`${key}: lists only the cards without a product, copies added up`, () => {
    const cards = unmatchedExportCards(adapterOf(key), [matched, unmatched, unmatched], ctx);
    assert.deepEqual(cards, [
      { name: "Rat", setName: "Eldraine, Tokens", number: "7", condition: "Near Mint", finish: "Foil", language: "English", quantity: 2 },
    ]);
    assert.equal(unmatchedExportCardCount(cards), 2);
  });
}

test("card kingdom: a foil copy of a card listed only as regular is unmatched", () => {
  assert.equal(unmatchedExportCards(adapterOf("cardkingdom"), [copyOf(matched.card, true)], ctx).length, 1);
});

test("the downloadable list escapes set names", () => {
  const csv = unmatchedExportCardsCsv(unmatchedExportCards(adapterOf("tcgplayer"), [unmatched], ctx));
  assert.equal(csv.split("\n")[1], 'Rat,"Eldraine, Tokens",7,Near Mint,Foil,English,1');
});

test("the response stays a plain CSV unless unmatched cards were asked for", async () => {
  const exported = { success: true as const, csv: "a,b", filename: "cards.csv" };
  const app = new Hono()
    .get("/csv", (c) => cardExportResponse(c, exported))
    .get("/json", (c) => cardExportResponse(c, { ...exported, unmatchedCards: [] }));
  const plain = await app.request("/csv");
  assert.match(plain.headers.get("content-type") ?? "", /text\/csv/);
  assert.equal(await plain.text(), "a,b");
  assert.deepEqual(await (await app.request("/json")).json(), { success: true, data: { csv: "a,b", unmatchedCards: [] } });
});
