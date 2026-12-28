import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardFoilTypeOptions,
  cardPriceFor,
  scanFoilType,
  unresolvedFinishOptions,
  type PlayingCard,
} from "@magic-vault/shared";
import {
  pokemonFinishes,
  pokemonFinishProducts,
  pokemonFoilOnlyFoilType,
  pokemonListsNonFoilPrinting,
  pokemonTcgplayerProductId,
} from "../src/lib/adapters/pokemon/finishes";
import type { PokemonCardDetail } from "../src/lib/interfaces/pokemon";

const riolu: PokemonCardDetail = {
  id: "me02.5-112",
  localId: "112",
  name: "Riolu",
  variants_detailed: [
    { type: "normal", size: "standard", thirdParty: { tcgplayer: 675924 } },
    { type: "reverse", size: "standard", foil: "friendball", thirdParty: { tcgplayer: 676942 } },
    { type: "reverse", size: "standard", foil: "energy", thirdParty: { tcgplayer: 677082 } },
  ],
};

test("patterned reverse holos with their own product become separate finishes", () => {
  assert.deepEqual(
    pokemonFinishes(riolu).map((finish) => finish.foilType),
    ["Reverse Holo (Friend Ball)", "Reverse Holo (Energy Symbol)"],
  );
  const products = pokemonFinishProducts({ tcgplayerId: "675924", raw: riolu } as PlayingCard);
  assert.deepEqual(
    products.map((product) => [product.foilType, product.productId, product.subTypes.at(-1)]),
    [
      ["Reverse Holo (Friend Ball)", 676942, "Reverse Holofoil"],
      ["Reverse Holo (Energy Symbol)", 677082, "Reverse Holofoil"],
    ],
  );
});

test("patterns sharing the main product, stamps and jumbo sizes collapse or drop", () => {
  const aerodactyl: PokemonCardDetail = {
    id: "base3-1",
    localId: "1",
    name: "Aerodactyl",
    pricing: { tcgplayer: { "unlimited-holofoil": { productId: 44418 } } },
    variants_detailed: [
      { type: "holo", size: "standard", foil: "galaxy", thirdParty: { tcgplayer: 44418 } },
      { type: "holo", size: "standard", foil: "galaxy", stamp: ["1st-edition"], thirdParty: { tcgplayer: 44418 } },
      { type: "holo", size: "standard", foil: "cosmos", stamp: ["pre-release"] },
      { type: "holo", size: "jumbo", thirdParty: { tcgplayer: 1 } },
    ],
  };
  assert.equal(pokemonTcgplayerProductId(aerodactyl.pricing), 44418);
  assert.deepEqual(pokemonFinishes(aerodactyl).map((finish) => finish.foilType), ["Holo"]);
});

test("the price follows the card's exact finish and never another one", () => {
  const card = {
    price: 0.15,
    priceFoil: 0.245,
    mainFoilTypes: ["Holo"],
    hasSeveralFoilTypes: true,
    finishPrices: {
      "Reverse Holo (Friend Ball)": { priceFoil: 0.21 },
      "Reverse Holo (Energy Symbol)": { priceFoil: 0.28 },
    },
  } as unknown as PlayingCard;
  assert.equal(cardPriceFor(card, { isFoil: true, foilType: "Reverse Holo (Energy Symbol)" }, "tcgplayer"), 0.28);
  assert.equal(cardPriceFor(card, { isFoil: true, foilType: "Reverse Holo" }, "tcgplayer"), null);
  assert.equal(cardPriceFor(card, { isFoil: true, foilType: "Holo" }, "tcgplayer"), 0.245);
  assert.equal(cardPriceFor(card, true, "tcgplayer"), null);
  assert.equal(cardPriceFor({ price: 0.15 }, true, "tcgplayer"), null);
  assert.equal(cardPriceFor({ priceFoil: 0.245 }, false, "tcgplayer"), null);
  assert.equal(cardPriceFor(card, false, "tcgplayer"), 0.15);
});

test("finish options come from the card and keep the current value", () => {
  const card = { foilTypes: ["Reverse Holo (Friend Ball)"] } as PlayingCard;
  assert.deepEqual(cardFoilTypeOptions(["Holo", "Reverse Holo"], card, "Reverse Holo"), [
    "Reverse Holo (Friend Ball)",
    "Reverse Holo",
  ]);
  assert.deepEqual(cardFoilTypeOptions(["Holo"], null, null), ["Holo"]);
});

test("the session finish narrows to the card's only pattern in that family", () => {
  const card = { foilTypes: ["Reverse Holo (Friend Ball)", "Holo"] } as PlayingCard;
  assert.equal(scanFoilType(card, "Reverse Holo"), "Reverse Holo (Friend Ball)");
  assert.equal(scanFoilType(card, "Holo"), "Holo");
  assert.equal(scanFoilType(card, null), null);
  const twoPatterns = { foilTypes: ["Reverse Holo (Poké Ball)", "Reverse Holo (Master Ball)"] } as PlayingCard;
  assert.equal(scanFoilType(twoPatterns, "Reverse Holo"), "Reverse Holo");
  assert.equal(scanFoilType(twoPatterns, "Reverse Holo (Master Ball)"), "Reverse Holo (Master Ball)");
});

test("a generic finish the card never comes in offers the patterns in its family", () => {
  const foilTypes = ["Holo", "Reverse Holo (Love Ball)", "Reverse Holo (Energy Symbol)"];
  const card = { foilTypes } as PlayingCard;
  const optionsFor = (foilType: string | null, isFoil = true) =>
    unresolvedFinishOptions(card, { isFoil, foilType });
  assert.deepEqual(optionsFor("Reverse Holo"), foilTypes.slice(1));
  assert.deepEqual(optionsFor("Reverse Holo (Love Ball)"), []);
  assert.deepEqual(optionsFor("Holo"), []);
  assert.deepEqual(optionsFor(null, false), []);
  const withPlainReverse = { foilTypes: ["Reverse Holo", "Reverse Holo (Poké Ball)"] } as PlayingCard;
  assert.deepEqual(unresolvedFinishOptions(withPlainReverse, { isFoil: true, foilType: "Reverse Holo" }), []);
});

test("a card TCGdex lists only in foil scans as foil even with no session finish", () => {
  const holoPromo: PokemonCardDetail = {
    id: "smp-SM199",
    localId: "SM199",
    name: "Psyduck",
    pricing: { tcgplayer: { holofoil: { productId: 188321 } } },
    variants_detailed: [{ type: "holo", size: "standard" }],
  };
  const foilOnlyFoilType = pokemonFoilOnlyFoilType(holoPromo, []);
  assert.equal(foilOnlyFoilType, "Holo");
  const card = { foilOnlyFoilType } as PlayingCard;
  assert.equal(scanFoilType(card, null), "Holo");
  assert.equal(scanFoilType(card, "Reverse Holo"), "Reverse Holo");
});

test("a listed normal variant wins over prices that only cover a foil finish", () => {
  const commonMissingNormalPrice: PokemonCardDetail = {
    id: "me02.5-039",
    localId: "039",
    name: "Psyduck",
    pricing: { tcgplayer: { "reverse-holofoil": { productId: 675851 } } },
    variants_detailed: [
      { type: "normal", size: "standard" },
      { type: "reverse", size: "standard" },
    ],
  };
  assert.equal(pokemonFoilOnlyFoilType(commonMissingNormalPrice, ["Reverse Holo"]), undefined);
  assert.equal(pokemonListsNonFoilPrinting(commonMissingNormalPrice), true);
});

test("saved cards without source data list no non-foil printing", () => {
  assert.equal(pokemonListsNonFoilPrinting(undefined), false);
});

test("cards with a non-foil printing keep the session finish", () => {
  const common: PokemonCardDetail = {
    id: "me02.5-039",
    localId: "039",
    name: "Psyduck",
    pricing: { tcgplayer: { normal: { productId: 675851 } } },
  };
  const unlimited: PokemonCardDetail = {
    id: "base3-53",
    localId: "53",
    name: "Psyduck",
    pricing: { tcgplayer: { unlimited: { productId: 1 }, "1st-edition": { productId: 1 } } },
  };
  assert.equal(pokemonFoilOnlyFoilType(common, []), undefined);
  assert.equal(pokemonFoilOnlyFoilType(unlimited, []), undefined);
  assert.equal(scanFoilType({} as PlayingCard, null), null);
});

test("only the variants decide, preferring a listed holo finish", () => {
  const cosmosHolo: PokemonCardDetail = {
    id: "x-1",
    localId: "1",
    name: "Psyduck",
    variants_detailed: [{ type: "holo", foil: "cosmos", size: "standard" }],
  };
  const reverseOnly: PokemonCardDetail = {
    id: "x-2",
    localId: "2",
    name: "Psyduck",
    variants_detailed: [{ type: "reverse", size: "standard" }],
  };
  const pricedReverseOnly: PokemonCardDetail = {
    id: "x-4",
    localId: "4",
    name: "Psyduck",
    pricing: { tcgplayer: { "reverse-holofoil": { productId: 4 } } },
  };
  assert.equal(
    pokemonFoilOnlyFoilType(cosmosHolo, ["Reverse Holo", "Holo (Cosmos)"]),
    "Holo (Cosmos)",
  );
  assert.equal(pokemonFoilOnlyFoilType(reverseOnly, []), "Reverse Holo");
  assert.equal(pokemonFoilOnlyFoilType(pricedReverseOnly, []), undefined);
  assert.equal(pokemonFoilOnlyFoilType({ id: "x-3", localId: "3", name: "Psyduck" }, []), undefined);
});
