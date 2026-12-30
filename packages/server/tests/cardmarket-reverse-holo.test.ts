import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import {
  cardPriceFor,
  DEFAULT_CONDITION_MULTIPLIERS,
  type PlayingCard,
} from "@magic-vault/shared";
import { singleStatementDb } from "../src/db";
import { cardmarketPriceRow } from "../src/lib/cardmarket-price-sync";
import { allLanguagesPricesOf } from "../src/lib/card-search/all-languages-prices";
import { applyCardmarketPrices } from "../src/lib/card-search/cardmarket-prices";
import { ADAPTERS_BY_GAME_KEY } from "../src/lib/card-search/resolve";
import type { CardmarketPriceGuideEntry } from "../src/lib/interfaces/cardmarket";
import type { RepriceCardRow } from "../src/lib/interfaces/reprice";
import { repriceInputsFromRow } from "../src/lib/reprice";

const guideEntry: CardmarketPriceGuideEntry = {
  idProduct: 725000,
  avg: 0.1,
  low: 0.02,
  trend: 0.07,
  avg1: 0.1,
  avg7: 0.1,
  avg30: 0.1,
  "avg-holo": 0.25,
  "low-holo": 0.03,
  "trend-holo": 0.27,
  "avg1-holo": 0.2,
  "avg7-holo": 0.2,
  "avg30-holo": 0.2,
};

async function pricedFrenchCard(context: TestContext, variantTypes: string[]): Promise<PlayingCard> {
  const adapter = ADAPTERS_BY_GAME_KEY.pokemon;
  const card = adapter?.normalizeStored(
    {
      id: "sv03-003",
      localId: "003",
      name: "Joliflor",
      variants_detailed: variantTypes.map((type) => ({ type, size: "standard" })),
      pricing: { cardmarket: { idProduct: 725000 } },
    },
    "sv03-003",
    "fr",
  );
  assert.ok(adapter && card);
  context.mock.method(singleStatementDb, "select", () => ({
    from: () => ({ where: async () => [cardmarketPriceRow(6, guideEntry)] }),
  }));
  return (await applyCardmarketPrices(adapter, [card]))[0];
}

const euroPriceOf = (card: PlayingCard, foilType?: string | null) =>
  cardPriceFor(card, { isFoil: foilType !== undefined, foilType }, "cardmarket");

test("the price guide's foil column is read under both of its names", () => {
  assert.equal(cardmarketPriceRow(6, guideEntry).avgFoil, 0.25);
  assert.equal(cardmarketPriceRow(6, guideEntry).lowFoil, 0.03);
  const magicEntry = { ...guideEntry, "avg-holo": undefined, "avg-foil": 0.35 };
  assert.equal(cardmarketPriceRow(1, magicEntry).avgFoil, 0.35);
});

test("a French reverse holo copy has its own Cardmarket price", async (context) => {
  const card = await pricedFrenchCard(context, ["normal", "reverse"]);
  assert.equal(euroPriceOf(card), 0.07);
  assert.equal(euroPriceOf(card, "Reverse Holo"), 0.27);
  assert.equal(euroPriceOf(card, null), 0.27);
  const pricesForOtherLanguages = { price: null, priceFoil: null, ...allLanguagesPricesOf(card) };
  assert.equal(cardPriceFor(pricesForOtherLanguages, { isFoil: true, foilType: "Reverse Holo" }, "cardmarket"), 0.27);
});

test("the reverse holo price never stands in for a holo", async (context) => {
  const holoRare = await pricedFrenchCard(context, ["holo", "reverse"]);
  assert.equal(euroPriceOf(holoRare, "Holo"), 0.07);
  assert.equal(euroPriceOf(holoRare, "Reverse Holo"), 0.27);
  assert.equal(euroPriceOf(holoRare, null), null);
  const allFinishes = await pricedFrenchCard(context, ["normal", "holo", "reverse"]);
  assert.equal(euroPriceOf(allFinishes, "Holo"), null);
  assert.equal(euroPriceOf(allFinishes, "Reverse Holo"), 0.27);
});

test("cards without a separate reverse holo ignore the foil column", async (context) => {
  for (const variantTypes of [["holo"], ["normal"]]) {
    const card = await pricedFrenchCard(context, variantTypes);
    assert.equal(euroPriceOf(card, "Reverse Holo"), null);
    assert.equal(card.priceEurFoil, null);
    assert.equal(card.cardmarketPriceFoil, undefined);
  }
  assert.equal(euroPriceOf(await pricedFrenchCard(context, ["reverse"]), "Reverse Holo"), 0.07);
});

test("pricing rules read the reverse holo's Cardmarket prices", async (context) => {
  let details = await pricedFrenchCard(context, ["holo", "reverse"]);
  const inputsOf = (foilType: string) =>
    repriceInputsFromRow(
      {
        game_key: "pokemon",
        is_foil: true,
        foil_type: foilType,
        condition: "NM",
        cm_price_foil: details.priceEurFoil,
        details,
      } as unknown as RepriceCardRow,
      { source: "cardmarket", conditionMultipliers: DEFAULT_CONDITION_MULTIPLIERS },
      "EUR",
    ).prices;
  const pricesOf = (foilType: string) => Object.values(inputsOf(foilType));
  assert.ok(pricesOf("Reverse Holo").includes(0.27));
  assert.ok(pricesOf("Holo").includes(0.07));
  assert.ok(!pricesOf("Holo").includes(0.27));
  details = { ...details, foilOnlyFoilType: undefined, mainFoilTypes: ["Holo"] };
  assert.equal(inputsOf("Holo").cmTrend, null);
});
