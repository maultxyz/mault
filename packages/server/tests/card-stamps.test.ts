import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardPriceFor,
  cardStampOptionsFor,
  detectCardStampRgba,
  detectedStampOf,
  detectsYugiohEditions,
  FIRST_EDITION_STAMP,
  printingMarkRegionsFor,
  STAMP_TEMPLATES,
  YUGIOH_EDITION_STAMP_OPTIONS,
  type PlayingCard,
  type RgbaImage,
  type StampTemplate,
} from "@magic-vault/shared";
import {
  pokemonStampProducts,
  pokemonStamps,
} from "../src/lib/adapters/pokemon/stamps";
import type { PokemonCardDetail } from "../src/lib/interfaces/pokemon";

const WIDTH = 448;
const HEIGHT = 626;

function syntheticCard(
  withStamp: boolean,
  template: StampTemplate = STAMP_TEMPLATES[0],
): RgbaImage {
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

test("a 1st Edition stamp is detected at every spot it is printed", () => {
  for (const template of STAMP_TEMPLATES) {
    const detection = detectCardStampRgba(syntheticCard(true, template), {
      stamps: [template.stamp],
      gameKey: template.gameKey,
    });
    assert.equal(detection?.stamp, template.stamp);
    assert.equal(detection?.isStampDetected, true, template.key);
  }
});

function framedWithYellowBorder(card: RgbaImage, scale: number, shiftX: number): RgbaImage {
  const data = new Uint8ClampedArray(card.data.length);
  const cardWidth = WIDTH * scale;
  const cardHeight = HEIGHT * scale;
  const left = (WIDTH - cardWidth) / 2 + shiftX;
  const top = (HEIGHT - cardHeight) / 2;
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const cardX = Math.floor((x - left) / scale);
      const cardY = Math.floor((y - top) / scale);
      const isOnCard = cardX >= 0 && cardY >= 0 && cardX < WIDTH && cardY < HEIGHT;
      const isOnBorder =
        isOnCard &&
        (cardX < 14 || cardY < 14 || cardX >= WIDTH - 14 || cardY >= HEIGHT - 14);
      const source = (cardY * WIDTH + cardX) * 4;
      const pixel = !isOnCard
        ? [220, 220, 220]
        : isOnBorder
          ? [240, 200, 40]
          : [card.data[source], card.data[source + 1], card.data[source + 2]];
      data.set([...pixel, 255], (y * WIDTH + x) * 4);
    }
  }
  return { width: WIDTH, height: HEIGHT, data };
}

test("a loosely framed Pokémon card is lined up by its yellow border", () => {
  const trainerTemplate = STAMP_TEMPLATES.find(({ key }) => key === "firstEditionTrainerStamp");
  for (const [template, scale, shiftX] of [
    [STAMP_TEMPLATES[0], 0.92, 12],
    [trainerTemplate, 0.93, -12],
  ] as const) {
    const framed = framedWithYellowBorder(syntheticCard(true, template), scale, shiftX);
    assert.equal(detectCardStampRgba(framed, firstEditionCard)?.isStampDetected, true);
    const unstamped = framedWithYellowBorder(syntheticCard(false), scale, shiftX);
    assert.equal(detectCardStampRgba(unstamped, firstEditionCard)?.isStampDetected, false);
  }
});

test("the Energy stamp spot is ignored on cards with HP", () => {
  const energyTemplate = STAMP_TEMPLATES.find(({ key }) => key === "firstEditionEnergyStamp");
  const image = syntheticCard(true, energyTemplate);
  assert.equal(detectCardStampRgba(image, firstEditionCard)?.isStampDetected, true);
  assert.equal(
    detectCardStampRgba(image, { ...firstEditionCard, toughness: "50" })?.isStampDetected,
    false,
  );
});

test("each stamp spot is listed once as a printing mark region", () => {
  const keys = printingMarkRegionsFor("pokemon", firstEditionCard).map(({ key }) => key);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(keys.includes("firstEditionTrainerStamp"));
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

test("the Pokémon 1st Edition stamp is never looked for on another game", () => {
  const detection = detectCardStampRgba(syntheticCard(true), {
    stamps: YUGIOH_EDITION_STAMP_OPTIONS,
    gameKey: "yugioh",
  });
  assert.equal(detection?.isStampDetected, false);
});

test("a detected Yu-Gi-Oh edition is only used while its detection is on", () => {
  const detection = { stamp: FIRST_EDITION_STAMP, score: 0.9, isStampDetected: true };
  assert.equal(detectedStampOf({ ...detection, gameKey: "yugioh" }, false), null);
  assert.equal(detectedStampOf({ ...detection, gameKey: "yugioh" }, true), FIRST_EDITION_STAMP);
  assert.equal(detectedStampOf({ ...detection, gameKey: "pokemon" }, false), FIRST_EDITION_STAMP);
  assert.equal(detectsYugiohEditions({ yugiohEditionDetection: true }), false);
  assert.equal(
    detectsYugiohEditions({ yugiohEditions: true, yugiohEditionDetection: true }),
    true,
  );
});

test("Yu-Gi-Oh editions are offered only while the flag is on", () => {
  const card = { stamps: YUGIOH_EDITION_STAMP_OPTIONS, gameKey: "yugioh" };
  assert.deepEqual(cardStampOptionsFor(card, null, true), YUGIOH_EDITION_STAMP_OPTIONS);
  assert.deepEqual(cardStampOptionsFor(card, null, false), []);
  assert.deepEqual(cardStampOptionsFor(card, "Unlimited", false), ["Unlimited"]);
  assert.deepEqual(cardStampOptionsFor(firstEditionCard, null, false), firstEditionCard.stamps);
});

test("a stamped copy is priced only from its own stamp", () => {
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
  assert.equal(cardPriceFor(card, { isFoil: true, stamp: "Staff" }, "tcgplayer"), null);
  assert.equal(cardPriceFor(card, { isFoil: false, stamp: FIRST_EDITION_STAMP }, "cardmarket"), null);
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
