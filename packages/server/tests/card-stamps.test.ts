import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardPriceFor,
  detectCardStampRgba,
  detectedStampOf,
  FIRST_EDITION_STAMP,
  PRIZE_PACK_STAMP,
  STAMP_TEMPLATES,
  type PlayingCard,
  type RgbaImage,
} from "@magic-vault/shared";
import {
  pokemonStampProducts,
  pokemonStamps,
} from "../src/lib/adapters/pokemon/stamps";
import { pokemonTcgtrackingStampProducts } from "../src/lib/adapters/pokemon/tcgtracking-stamps";
import type { PokemonCardDetail } from "../src/lib/interfaces/pokemon";

const WIDTH = 448;
const HEIGHT = 626;

function syntheticCard(withStamp: boolean): RgbaImage {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const offset = (y * WIDTH + x) * 4;
      const value = 200 + ((x * 7 + y * 3) % 30);
      data[offset] = value;
      data[offset + 1] = value - 20;
      data[offset + 2] = value - 60;
      data[offset + 3] = 255;
    }
  }
  if (withStamp) {
    const [template] = STAMP_TEMPLATES;
    const { region, values } = template;
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        const column = Math.floor(((x / WIDTH - region.x) / region.width) * region.gridWidth);
        const row = Math.floor(((y / HEIGHT - region.y) / region.height) * region.gridHeight);
        if (column < 0 || row < 0 || column >= region.gridWidth || row >= region.gridHeight) {
          continue;
        }
        const value = values[row * region.gridWidth + column];
        const offset = (y * WIDTH + x) * 4;
        data[offset] = value;
        data[offset + 1] = value;
        data[offset + 2] = value;
      }
    }
  }
  return { width: WIDTH, height: HEIGHT, data };
}

const firstEditionCard = { stamps: [FIRST_EDITION_STAMP, "Staff"] };

test("a 1st Edition stamp is detected where the card has a 1st Edition variant", () => {
  const detection = detectCardStampRgba(syntheticCard(true), firstEditionCard);
  assert.equal(detection?.stamp, FIRST_EDITION_STAMP);
  assert.equal(detection?.isStampDetected, true);
});

test("an unstamped card is not reported as 1st Edition", () => {
  const detection = detectCardStampRgba(syntheticCard(false), firstEditionCard);
  assert.equal(detection?.isStampDetected, false);
});

test("stamps are only looked for on cards that have a variant with them", () => {
  assert.equal(detectCardStampRgba(syntheticCard(true), { stamps: ["Staff"] }), null);
  assert.equal(detectCardStampRgba(syntheticCard(true), {}), null);
  assert.equal(detectCardStampRgba(syntheticCard(true), null), null);
});

test("a stamped copy is priced from its stamp on TCGplayer and from the regular printing elsewhere", () => {
  const card = {
    id: "base1-4",
    name: "Charizard",
    price: 300,
    priceFoil: 400,
    priceEur: 250,
    stampPrices: { [FIRST_EDITION_STAMP]: { price: 9000, priceFoil: 12000 } },
  } as unknown as PlayingCard;
  assert.equal(cardPriceFor(card, { isFoil: true, stamp: FIRST_EDITION_STAMP }, "tcgplayer"), 12000);
  assert.equal(cardPriceFor(card, { isFoil: false, stamp: FIRST_EDITION_STAMP }, "tcgplayer"), 9000);
  assert.equal(cardPriceFor(card, { isFoil: true, stamp: "Staff" }, "tcgplayer"), 400);
  assert.equal(cardPriceFor(card, { isFoil: false, stamp: FIRST_EDITION_STAMP }, "cardmarket"), 250);
});

function prizePackTemplate() {
  return STAMP_TEMPLATES.find((template) => template.stamp === PRIZE_PACK_STAMP)!;
}

function cardWithStampAt(x: number, y: number): RgbaImage {
  const image = syntheticCard(false);
  const { region, values } = prizePackTemplate();
  for (let row = 0; row < region.gridHeight; row++) {
    for (let column = 0; column < region.gridWidth; column++) {
      const value = values[row * region.gridWidth + column];
      const left = Math.floor((x + (column * region.width) / region.gridWidth) * WIDTH);
      const right = Math.floor((x + ((column + 1) * region.width) / region.gridWidth) * WIDTH);
      const top = Math.floor((y + (row * region.height) / region.gridHeight) * HEIGHT);
      const bottom = Math.floor((y + ((row + 1) * region.height) / region.gridHeight) * HEIGHT);
      for (let py = top; py < bottom; py++) {
        for (let px = left; px < right; px++) {
          const offset = (py * WIDTH + px) * 4;
          image.data[offset] = value;
          image.data[offset + 1] = value;
          image.data[offset + 2] = value;
        }
      }
    }
  }
  return image;
}

const prizePackCard = { stamps: [PRIZE_PACK_STAMP] };

test("a Play! Pokémon stamp is found on either side of the art and in a basic Energy's bottom corner", () => {
  for (const [x, y] of [[0.79, 0.38], [0.74, 0.52], [0.02, 0.55], [0.795, 0.84]]) {
    const detection = detectCardStampRgba(cardWithStampAt(x, y), prizePackCard);
    assert.equal(detection?.stamp, PRIZE_PACK_STAMP);
    assert.equal(detection?.isStampDetected, true, `stamp at ${x}, ${y}`);
  }
  assert.equal(detectCardStampRgba(syntheticCard(false), prizePackCard)?.isStampDetected, false);
  assert.equal(detectCardStampRgba(cardWithStampAt(0.79, 0.38), firstEditionCard)?.stamp, FIRST_EDITION_STAMP);
});

test("a detected Prize Pack stamp is only kept while its feature flag is on", () => {
  const detection = { stamp: PRIZE_PACK_STAMP, score: 0.97, isStampDetected: true };
  assert.equal(detectedStampOf(detection, { isPrizePackStampDetectionEnabled: false }), null);
  assert.equal(detectedStampOf(detection, { isPrizePackStampDetectionEnabled: true }), PRIZE_PACK_STAMP);
  assert.equal(
    detectedStampOf({ stamp: FIRST_EDITION_STAMP, score: 0.9, isStampDetected: true }, { isPrizePackStampDetectionEnabled: false }),
    FIRST_EDITION_STAMP,
  );
});

test("Prize Pack products from TCGplayer add a stamp after TCGdex's own stamped variants", () => {
  const raw = {
    variants_detailed: [{ type: "holo", stamp: ["1st-edition"], thirdParty: { tcgplayer: 106999 } }],
    tcgtrackingStampProducts: [
      { stamp: PRIZE_PACK_STAMP, isFoil: false, productId: 489317, subTypes: ["Normal", "Holofoil"] },
    ],
  } as unknown as PokemonCardDetail;
  assert.deepEqual(pokemonStamps(raw), ["1st Edition", PRIZE_PACK_STAMP]);
  assert.deepEqual(pokemonStampProducts(raw).map(({ stamp, productId }) => [stamp, productId]), [
    ["1st Edition", 106999],
    [PRIZE_PACK_STAMP, 489317],
  ]);
});

test("Prize Pack catalog products map to plain and Cosmos Holo stamp products", () => {
  const set = { id: 20, name: "Prize Pack Series Cards", abbreviation: null };
  const product = (id: number, name: string) => ({
    product: { id, name, number: "193/264", rarity: null, ext_data: null, image_url: null },
    set,
  });
  assert.deepEqual(
    pokemonTcgtrackingStampProducts(product(1, "Latias - 193/264")).map(({ isFoil, isFinishProduct }) => [isFoil, isFinishProduct]),
    [[false, false], [true, false]],
  );
  assert.deepEqual(
    pokemonTcgtrackingStampProducts(product(2, "Latias - 193/264 (Cosmos Holo)")).map(({ isFoil, isFinishProduct }) => [isFoil, isFinishProduct]),
    [[true, true]],
  );
  assert.deepEqual(pokemonTcgtrackingStampProducts({ ...product(3, "Latias"), set: { ...set, name: "SWSH08: Fusion Strike" } }), []);
});

test("Pokémon stamped variants become labelled stamps priced from their own products", () => {
  const raw = {
    variants_detailed: [
      { type: "holo", thirdParty: { tcgplayer: 42382 } },
      { type: "holo", stamp: ["1st-edition"], thirdParty: { tcgplayer: 106999 } },
      { type: "normal", stamp: ["set-logo", "staff"], thirdParty: { tcgplayer: 555 } },
      { type: "normal", stamp: ["pre-release"], size: "jumbo", thirdParty: { tcgplayer: 777 } },
    ],
  } as unknown as PokemonCardDetail;
  assert.deepEqual(pokemonStamps(raw), ["1st Edition", "Set Logo + Staff"]);
  assert.deepEqual(pokemonStampProducts(raw), [
    { stamp: "1st Edition", isFoil: true, productId: 106999, subTypes: ["1st Edition Holofoil"] },
    { stamp: "Set Logo + Staff", isFoil: false, productId: 555, subTypes: ["Normal"] },
  ]);
});
