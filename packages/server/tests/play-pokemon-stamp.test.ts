import assert from "node:assert/strict";
import { test } from "node:test";
import {
  appendPrintingMarksFormFields,
  detectPlayPokemonStamp,
  detectPlayPokemonStampRgba,
  parsePrintedLanguageCodeFormValue,
  PLAY_POKEMON_STAMP_FORM_FIELD,
  PLAY_POKEMON_STAMP_TEMPLATE,
  rotateRgba180,
  wholeImageHomography,
  type RgbaImage,
} from "@magic-vault/shared";
import {
  buildCardMatchSegment,
  closestPrintingWithFlag,
  flagOfCard,
  playPokemonStampOfRow,
} from "../src/lib/card-match-search";
import { MILO_EMBEDDING_DIM } from "../src/lib/constants/card-search";

const WIDTH = 320;
const HEIGHT = 448;

function plainCard(): RgbaImage {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const offset = (y * WIDTH + x) * 4;
      const value = 90 + ((x * 7 + y * 3) % 60);
      data[offset] = value;
      data[offset + 1] = value;
      data[offset + 2] = value;
      data[offset + 3] = 255;
    }
  }
  return { width: WIDTH, height: HEIGHT, data };
}

function cardWithStampAt(x: number, y: number): RgbaImage {
  const image = plainCard();
  const { width, height, gridWidth, gridHeight, values } = PLAY_POKEMON_STAMP_TEMPLATE;
  for (let row = 0; row < gridHeight; row++) {
    for (let column = 0; column < gridWidth; column++) {
      const value = values[row * gridWidth + column];
      const left = Math.floor((x + (column * width) / gridWidth) * WIDTH);
      const right = Math.floor((x + ((column + 1) * width) / gridWidth) * WIDTH);
      const top = Math.floor((y + (row * height) / gridHeight) * HEIGHT);
      const bottom = Math.floor((y + ((row + 1) * height) / gridHeight) * HEIGHT);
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

test("the Play! Pokémon stamp is found beside the art and in a basic Energy's bottom corner", () => {
  for (const [x, y] of [[0.79, 0.38], [0.74, 0.52], [0.02, 0.55], [0.795, 0.84]]) {
    assert.equal(detectPlayPokemonStampRgba(cardWithStampAt(x, y), "pokemon"), true, `stamp at ${x}, ${y}`);
  }
  assert.equal(detectPlayPokemonStampRgba(plainCard(), "pokemon"), false);
});

test("stamp detection runs only for Pokémon and follows the scan orientation", () => {
  const stamped = cardWithStampAt(0.79, 0.38);
  assert.equal(detectPlayPokemonStampRgba(stamped, "mtg"), null);
  const upsideDown = rotateRgba180(stamped);
  assert.equal(detectPlayPokemonStamp(upsideDown, wholeImageHomography(upsideDown), "pokemon", "rotated"), true);
});

test("the detected stamp travels with the printing marks in the search form", () => {
  const fields = new Map<string, string>();
  const form = { append: (name: string, value: string) => void fields.set(name, value) };
  appendPrintingMarksFormFields(form, { gameKey: "pokemon", encoded: "x", printedLanguageCode: null, playPokemonStamp: true });
  assert.equal(parsePrintedLanguageCodeFormValue(fields.get(PLAY_POKEMON_STAMP_FORM_FIELD)), true);
  assert.equal(fields.has("printedLanguageCode"), false);
  assert.equal(fields.get("printingMarksGameKey"), "pokemon");
});

function indexRow(cardId: string, playPokemonStamp: boolean | null, embeddingValue: number) {
  const embedding = new Float32Array(MILO_EMBEDDING_DIM).fill(1);
  embedding[0] = embeddingValue;
  return {
    cardId,
    name: "Latias",
    setCode: "swsh8",
    collectorNumber: "193",
    rarePrinting: false,
    promoPrinting: false,
    playPokemonStamp,
    embedding,
    backEmbedding: null,
  };
}

test("the match index picks the closest same-name printing that agrees with the stamp", () => {
  const segment = buildCardMatchSegment("pokemon", "en", [
    indexRow("swsh8-193", false, 1),
    indexRow("tcgp-515000", true, 1.1),
    indexRow("tcgp-515001", true, 1.5),
    indexRow("other", null, 1),
  ]);
  assert.equal(playPokemonStampOfRow(segment, 0), false);
  assert.equal(playPokemonStampOfRow(segment, 3), null);
  assert.equal(flagOfCard([segment], "tcgp-515000", playPokemonStampOfRow), true);
  const query = new Float32Array(MILO_EMBEDDING_DIM).fill(1);
  assert.equal(closestPrintingWithFlag([segment], "Latias", playPokemonStampOfRow, true, query)?.row, 1);
  assert.equal(closestPrintingWithFlag([segment], "Latias", playPokemonStampOfRow, false, query)?.row, 0);
});
