import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildExportCsv,
  cardPriceFor,
  cardStampOptionsFor,
  needsTokenBackChoice,
  powertoolsCardmarketAdapter,
  tokenBackLabelParts,
  tokenBackReviewPatch,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import {
  parseTokenPairing,
  scryfallTokenBacks,
  scryfallTokenPairings,
} from "../src/lib/adapters/scryfall/token-pairings";
import { allLanguagesPricesOf } from "../src/lib/card-search/all-languages-prices";
import { cardmarketTokenBackPriceSource } from "../src/lib/card-search/cardmarket-prices";
import {
  tcgplayerStampProductsOf,
  tcgplayerTokenBackProducts,
  withTokenBackPrices,
} from "../src/lib/card-search/token-back-prices";
import { scryfallAdapter } from "../src/lib/adapters/scryfall/search";
import type { SyncSourceCard } from "../src/lib/interfaces/card-search";
import type { TcgtrackingCatalogEntry } from "../src/lib/interfaces/tcgtracking";

const token = (id: string, name: string, set: string, number: string, extra = {}) =>
  ({
    id,
    name,
    data: JSON.stringify({
      layout: "token",
      name,
      set,
      collector_number: number,
      released_at: "2024-08-02",
      ...extra,
    }),
  }) as unknown as SyncSourceCard;

const product = (id: number, name: string, number: string, extra = {}) =>
  ({
    product: { id, name, number, ...extra },
    set: { id: 1, name: "Bloomburrow", abbreviation: "BLB", published_on: "2024-08-02" },
  }) as unknown as TcgtrackingCatalogEntry;

const cardmarket = (idProduct: number, name: string) => ({
  idProduct,
  name,
  idExpansion: 7,
  idMetacard: idProduct,
});

const rabbit = token("rabbit", "Rabbit", "tblb", "3");
const treasure = token("treasure", "Treasure", "tblb", "29");
const cat = token("cat", "Cat", "tblb", "26");
const rabbitTreasure = product(100, "Rabbit // Treasure Double-Sided Token", "3 // 29", {
  scryfall_id: "rabbit",
  cardmarket_id: 900,
});
const catTreasure = product(101, "Cat (0026) // Treasure Double-sided Token", "0026 // 0029");
const cardmarketProducts = [
  cardmarket(900, "Rabbit Token (W 1/1) // Treasure Token"),
  cardmarket(901, "Treasure Token // Cat Token (G 2/2)"),
];

test("token pairings: both sides list each other, with the checked Cardmarket product", async () => {
  const pairings = await scryfallTokenPairings(
    [rabbit, treasure, cat],
    [rabbitTreasure, catTreasure],
    async () => cardmarketProducts,
  );

  assert.deepEqual(pairings.get("rabbit"), [
    { back: "Treasure (29)", productId: 100, cardmarketId: 900, backCardId: "treasure" },
  ]);
  assert.deepEqual(pairings.get("treasure"), [
    { back: "Cat (26)", productId: 101, cardmarketId: 901, backCardId: "cat" },
    { back: "Rabbit (3)", productId: 100, cardmarketId: 900, backCardId: "rabbit" },
  ]);
});

test("token pairings: a Cardmarket product of another pairing is refused", async () => {
  const wrong = product(100, "Rabbit // Treasure Double-Sided Token", "3 // 29", {
    cardmarket_id: 901,
  });
  const pairings = await scryfallTokenPairings([rabbit, treasure], [wrong], async () => [
    cardmarketProducts[1],
  ]);

  assert.deepEqual(pairings.get("rabbit"), [{ back: "Treasure (29)", productId: 100, backCardId: "treasure" }]);
});

test("token pairings: several matching Cardmarket products leave the ID blank", async () => {
  const pairings = await scryfallTokenPairings(
    [rabbit, treasure, cat],
    [rabbitTreasure, catTreasure],
    async () => [...cardmarketProducts, cardmarket(902, "Cat Token (G 2/2) // Treasure Token")],
  );

  assert.equal(pairings.get("cat")?.[0].cardmarketId, undefined);
});

test("token pairings: products that are not a numbered pair are skipped", () => {
  assert.equal(parseTokenPairing({ name: "Punch Card Token (1 // 2)", number: "1 // 2" }), null);
  assert.equal(
    parseTokenPairing({ name: "Merfolk // Treasure Double-Sided Token", number: "1" }),
    null,
  );
  assert.equal(parseTokenPairing({ name: "Fire // Ice", number: "1 // 2" }), null);
});

test("token pairings: a card with two faces of its own gets no pairings", async () => {
  const twoFaced = token("rabbit", "Rabbit", "tblb", "3", { layout: "double_faced_token" });

  const pairings = await scryfallTokenPairings(
    [twoFaced, treasure],
    [rabbitTreasure],
    async () => cardmarketProducts,
  );

  assert.equal(pairings.has("rabbit"), false);
});

const tokenBacks = scryfallTokenBacks({
  tcgtrackingTokenPairings: [
    { back: "Treasure (29)", productId: 100, cardmarketId: 900, backCardId: "4a1b2c3d" },
    { back: "Cat (26)", productId: 101 },
  ],
});
const card = {
  id: "rabbit",
  name: "Rabbit",
  set: "tblb",
  setName: "Bloomburrow Tokens",
  collectorNumber: "3",
  rarity: "common",
  priceEur: 5,
  tokenBacks,
  stampPrices: { "Treasure (29)": { price: 0.25 } },
  raw: { cardmarket_id: 555 },
} as unknown as PlayingCardWithDistance;
const pricedCard = withTokenBackPrices(
  card,
  cardmarketTokenBackPriceSource(
    new Map([
      [900, { productId: 900, low: 0.1, trend: 0.3, avg: null, avg7: null, avg30: null } as never],
    ]),
  ),
);

test("token backs: the chosen side sets the price on both marketplaces", () => {
  const priceWith = (stamp: string, source: "tcgplayer" | "cardmarket") =>
    cardPriceFor(pricedCard, { isFoil: false, stamp }, source);

  assert.equal(priceWith("Treasure (29)", "tcgplayer"), 0.25);
  assert.equal(priceWith("Treasure (29)", "cardmarket"), 0.3);
  assert.equal(priceWith("Cat (26)", "cardmarket"), null);
});

test("token backs: other languages keep only the Cardmarket price", () => {
  const kept = allLanguagesPricesOf(pricedCard).stampPrices?.["Treasure (29)"];

  assert.equal(kept?.price, undefined);
  assert.equal(kept?.priceEur, 0.3);
});

test("token backs: exports use the chosen pairing's Cardmarket product, or none", () => {
  const productIdWith = (stamp?: string) =>
    buildExportCsv(
      powertoolsCardmarketAdapter,
      [{ card, stamp } as never],
      { isMtg: true, fieldDefinitions: [], gameKey: "mtg" },
      true,
    )
      .split("\n")[1]
      .split(",")[0];

  assert.equal(productIdWith("Treasure (29)"), "900");
  assert.equal(productIdWith("Cat (26)"), "");
  assert.equal(productIdWith(), "555");
});

test("token backs: a copy waits for its other side until it is chosen or reviewed", () => {
  assert.equal(needsTokenBackChoice({ card }), true);
  assert.equal(needsTokenBackChoice({ card, stamp: "Cat (26)" }), false);
  assert.equal(needsTokenBackChoice({ card, reviewed: true }), false);
  assert.deepEqual(tokenBackReviewPatch(card, "Cat (26)"), {
    reviewed: true,
    lowConfidenceMatch: false,
  });
  assert.deepEqual(tokenBackReviewPatch(card, "1st Edition"), {});
});

test("token backs: the picker lists them only with the flag on", () => {
  assert.deepEqual(cardStampOptionsFor(card, null, false), []);
  assert.deepEqual(cardStampOptionsFor(card, null, false, true), ["Treasure (29)", "Cat (26)"]);
});

test("token backs: TCGplayer sells each pair as the back's product in both finishes", () => {
  const pricing = scryfallAdapter.tcgplayer!;
  assert.equal(pricing.stampProducts, undefined);
  assert.deepEqual(
    tcgplayerStampProductsOf(pricing, card).map(({ stamp, isFoil, productId, subTypes }) => [stamp, isFoil, productId, subTypes]),
    [
      ["Treasure (29)", false, 100, ["Normal"]],
      ["Treasure (29)", true, 100, ["Foil"]],
      ["Cat (26)", false, 101, ["Normal"]],
      ["Cat (26)", true, 101, ["Foil"]],
    ],
  );
  const refusingCat = { ...card, raw: { ...(card.raw as object), tcgtrackingRefusedProductIds: [101] } };
  assert.deepEqual(
    [...new Set(tcgplayerTokenBackProducts(pricing, refusingCat).map(({ stamp }) => stamp))],
    ["Treasure (29)"],
  );
});

test("token backs show the back's own card art when sync found it, and split its label for display", () => {
  assert.deepEqual(tokenBacks[0].image, {
    small: "https://cards.scryfall.io/small/front/4/a/4a1b2c3d.jpg",
    normal: "https://cards.scryfall.io/normal/front/4/a/4a1b2c3d.jpg",
  });
  assert.equal(tokenBacks[1].image, undefined);
  assert.deepEqual(tokenBackLabelParts("Treasure (29)"), { name: "Treasure", number: "29", detail: null });
  assert.deepEqual(tokenBackLabelParts("Spirit (0012) Foil"), { name: "Spirit", number: "0012", detail: "Foil" });
  assert.deepEqual(tokenBackLabelParts("Copy"), { name: "Copy", number: null, detail: null });
});
