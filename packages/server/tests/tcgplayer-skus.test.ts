import assert from "node:assert/strict";
import { test } from "node:test";
import type { GroupedEntry, PlayingCard } from "@magic-vault/shared";
import {
  parseScryfallTcgplayerProductName,
  scryfallMainProduct,
  scryfallSeparateFoilProducts,
} from "../src/lib/adapters/scryfall/tcgplayer-products";
import { soleSeparateFoilProduct } from "../src/lib/card-search/tcgplayer-prices";
import { ADAPTERS_BY_GAME_KEY } from "../src/lib/card-search/resolve";
import type { TcgplayerSkuRow } from "../src/lib/interfaces/tcgplayer-skus";
import type { TcgtrackingProduct } from "../src/lib/interfaces/tcgtracking";
import { entrySkuId, exactSkuRow, skuTargetsFor } from "../src/lib/tcgplayer-skus";

type Finish = Partial<Pick<GroupedEntry, "isFoil" | "foilType" | "stamp">>;

function skuFor(gameKey: string, card: PlayingCard, finish: Finish, skus: Record<string, number>): number | null {
  const pricing = ADAPTERS_BY_GAME_KEY[gameKey].tcgplayer!;
  const entry: GroupedEntry = { card, quantity: 1, isFoil: false, condition: "NM", language: "en", ...finish } as GroupedEntry;
  const rows = Object.entries(skus).map(([key, nearMintSkuId]) => {
    const [productId, variant] = key.split(":");
    return { productId: Number(productId), variant, language: "EN", nearMintSkuId } as TcgplayerSkuRow;
  });
  const matches = skuTargetsFor(pricing, entry).flatMap((target) => {
    const row = exactSkuRow(target, rows.filter(({ productId }) => productId === target.productId));
    return row ? [row.nearMintSkuId] : [];
  });
  return matches.length === 1 ? matches[0] : null;
}

function mtgCard(raw: object): PlayingCard {
  return ADAPTERS_BY_GAME_KEY.mtg.normalizeStored(
    { id: "card", name: "Card", set: "sta", set_name: "Set", collector_number: "19", prices: {}, ...raw },
    "card",
    "en",
  )!;
}

function product(id: number, name: string): TcgtrackingProduct {
  return { id, name, number: "1", rarity: null, ext_data: null, image_url: null, scryfall_id: "card" };
}

const opt = mtgCard({
  finishes: ["nonfoil", "foil", "etched"],
  tcgplayer_id: 233373,
  tcgplayer_etched_id: 233374,
  tcgtrackingProductId: 233374,
});
const optSkus = { "233373:Normal": 4883568, "233373:Foil": 1, "233374:Foil": 4785829 };

test("each Opt finish exports its own SKU even with the old etched link stored", () => {
  assert.equal(opt.tcgplayerId, "233373");
  assert.equal(skuFor("mtg", opt, {}, optSkus), 4883568);
  assert.equal(skuFor("mtg", opt, { isFoil: true, foilType: "Traditional" }, optSkus), 1);
  assert.equal(skuFor("mtg", opt, { isFoil: true }, optSkus), null);
  assert.equal(skuFor("mtg", opt, { isFoil: true, foilType: "Etched" }, optSkus), 4785829);
});

test("a finish without its own SKU never takes another one", () => {
  assert.equal(skuFor("mtg", opt, {}, { "233373:Foil": 1, "233374:Foil": 2 }), null);
  assert.equal(skuFor("mtg", opt, { isFoil: true, foilType: "Traditional" }, { "233373:Normal": 1, "233374:Foil": 2 }), null);
});

test("a surge foil sold as its own product is only used for surge copies", () => {
  const card = mtgCard({
    finishes: ["nonfoil", "foil"],
    promo_types: ["surgefoil"],
    tcgplayer_id: 10,
    tcgtrackingFinishProducts: [{ foilType: "Surge", productId: 11 }],
  });
  const skus = { "10:Normal": 1, "11:Foil": 2 };
  assert.equal(skuFor("mtg", card, {}, skus), 1);
  assert.equal(skuFor("mtg", card, { isFoil: true, foilType: "Surge" }, skus), 2);
  assert.equal(skuFor("mtg", card, { isFoil: true }, skus), 2);
  assert.equal(skuFor("mtg", card, { isFoil: true, foilType: "Traditional" }, skus), null);
});

test("an etched-only card uses its linked etched product", () => {
  const card = mtgCard({ finishes: ["etched"], tcgplayer_etched_id: 20, tcgtrackingProductId: 20 });
  assert.equal(skuFor("mtg", card, { isFoil: true, foilType: "Etched" }, { "20:Foil": 3 }), 3);
});

test("other games keep Holofoil and Reverse Holofoil, editions and foilings apart", () => {
  const pokemon = { id: "p", name: "P", tcgplayerId: "5", raw: {} } as unknown as PlayingCard;
  const both = { "5:Holofoil": 1, "5:Reverse Holofoil": 2 };
  assert.equal(skuFor("pokemon", pokemon, { isFoil: true, foilType: "Holo" }, both), 1);
  assert.equal(skuFor("pokemon", pokemon, { isFoil: true, foilType: "Reverse Holo" }, both), 2);
  assert.equal(skuFor("pokemon", pokemon, { isFoil: true }, both), null);
  assert.equal(skuFor("pokemon", pokemon, {}, both), null);
  const yugioh = { id: "y", name: "Y", tcgplayerId: "6", raw: {} } as unknown as PlayingCard;
  const editions = { "6:1st Edition": 1, "6:Unlimited": 2 };
  assert.equal(skuFor("yugioh", yugioh, { stamp: "Unlimited" }, { "6:1st Edition": 1 }), null);
  assert.equal(skuFor("yugioh", yugioh, { isFoil: true, foilType: "Foil" }, editions), null);
  const fab = { id: "f", name: "F", tcgplayerId: "7", raw: { printing: { foiling: "R", edition: "U" } } } as unknown as PlayingCard;
  const rainbow = { "7:Unlimited Edition Rainbow Foil": 1, "7:Normal": 2 };
  assert.equal(skuFor("fab", fab, { isFoil: true, foilType: "Rainbow Foil" }, rainbow), 1);
  assert.equal(skuFor("fab", fab, { isFoil: true, foilType: "Cold Foil" }, rainbow), null);
});

test("foil products are read from the TCGplayer name", () => {
  assert.deepEqual(parseScryfallTcgplayerProductName("Brainstone (Retro Frame) (Foil Etched)"), { baseName: "Brainstone (Retro Frame)", foilType: "Etched" });
  assert.deepEqual(parseScryfallTcgplayerProductName("Treasure Token (2094) (Rainbow Foil)"), { baseName: "Treasure Token (2094)", foilType: "Rainbow" });
  assert.deepEqual(parseScryfallTcgplayerProductName("Bloodghast (006)"), { baseName: "Bloodghast (006)", foilType: null });
  const regular = product(1, "Foot Chopper");
  const surge = product(2, "Foot Chopper (Surge Foil)");
  assert.equal(scryfallMainProduct([surge, regular]), regular);
  assert.deepEqual(scryfallSeparateFoilProducts(regular, [regular, surge]), [{ foilType: "Surge", productId: 2 }]);
});

test("a token with several possible backs has no main product", () => {
  assert.equal(scryfallMainProduct([product(1, "Bird // Food Double-Sided Token"), product(2, "Bird // Rat Double-Sided Token")]), null);
});

test("MTG cards never carry Scryfall's own prices", () => {
  const card = mtgCard({ finishes: ["nonfoil", "foil"], tcgplayer_id: 10, prices: { usd: "1.00", usd_foil: "2.00", usd_etched: "3.00" } });
  assert.equal(card.price, null);
  assert.equal(card.priceFoil, null);
});

test("a card's foil price comes from its only separate foil product, unless the main product sells foils", () => {
  const surge = { foilType: "Surge", productId: 11, subTypes: ["Foil"] };
  const etched = { foilType: "Etched", productId: 12, subTypes: ["Foil"] };
  const subTypes = { price: ["Normal"], priceFoil: ["Foil"] };
  assert.equal(soleSeparateFoilProduct([surge], 10, subTypes, new Set(["Normal"])), surge);
  assert.equal(soleSeparateFoilProduct([surge], 10, subTypes, new Set(["Normal", "Foil"])), undefined);
  assert.equal(soleSeparateFoilProduct([surge, etched], 10, subTypes, new Set(["Normal"])), undefined);
  assert.equal(soleSeparateFoilProduct([surge], 10, subTypes, undefined), undefined);
});

test("a copy resolves to the SKU of its own finish, condition and language", () => {
  const rows = [
    { productId: 233373, variant: "Normal", language: "EN", nearMintSkuId: 1, lightlyPlayedSkuId: 2 },
    { productId: 233373, variant: "Foil", language: "EN", nearMintSkuId: 3 },
    { productId: 233373, variant: "Normal", language: "DE", nearMintSkuId: 4 },
    { productId: 233374, variant: "Foil", language: "EN", nearMintSkuId: 5 },
  ] as TcgplayerSkuRow[];
  const skuOf = (copy: Partial<GroupedEntry>) =>
    entrySkuId(
      ADAPTERS_BY_GAME_KEY.mtg.tcgplayer!,
      { card: opt, quantity: 1, isFoil: false, condition: "NM", language: "en", ...copy } as GroupedEntry,
      rows,
    );
  assert.equal(skuOf({}), 1);
  assert.equal(skuOf({ condition: "LP" }), 2);
  assert.equal(skuOf({ isFoil: true, foilType: "Traditional" }), 3);
  assert.equal(skuOf({ language: "de" }), 4);
  assert.equal(skuOf({ isFoil: true, foilType: "Etched" }), 5);
  assert.equal(skuOf({ isFoil: true }), null);
  assert.equal(skuOf({ condition: "HP" }), null);
});
