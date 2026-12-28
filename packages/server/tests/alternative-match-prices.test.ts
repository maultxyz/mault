import assert from "node:assert/strict";
import { test } from "node:test";
import { cardFinishPricesFor, type PlayingCard } from "@magic-vault/shared";
import { applyCardPricesToAlternativeMatches } from "../src/lib/card-search/card-prices";

const alternative = (id: string, lang = "en") =>
  ({ id, lang, name: "Gloom Sower", set: "m21", collectorNumber: "100", price: 99 }) as never;

function readerWithRows(rows: { lang: string; cardId: string; price: number }[]) {
  let readCount = 0;
  const reader = {
    select: () => ({
      from: () => ({
        where: async () => {
          readCount += 1;
          return rows.map((row) => ({ ...row, priceFoil: null, details: null }));
        },
      }),
    }),
  };
  return { reader: reader as never, readCount: () => readCount };
}

test("alternatives show their stored price, never the one saved with the scan", async () => {
  const { reader, readCount } = readerWithRows([
    { lang: "en", cardId: "m21", price: 0.19 },
    { lang: "ja", cardId: "m21", price: 0.5 },
  ]);
  const [first, second, third] = await applyCardPricesToAlternativeMatches(
    "mtg",
    "en",
    [
      { scanId: "a", alternativeMatches: [alternative("m21"), alternative("unpriced")] },
      { scanId: "b", alternativeMatches: undefined },
      { scanId: "c", alternativeMatches: [alternative("m21", "ja")] },
    ],
    reader,
  );
  assert.deepEqual(first.alternativeMatches?.map((card) => card.price), [0.19, null]);
  assert.equal(second.alternativeMatches, undefined);
  assert.deepEqual(third.alternativeMatches?.map((card) => card.price), [0.5]);
  assert.equal(readCount(), 1);
});

test("scans without alternatives read no prices", async () => {
  const { reader, readCount } = readerWithRows([]);
  await applyCardPricesToAlternativeMatches("mtg", "en", [{ alternativeMatches: undefined }], reader);
  assert.equal(readCount(), 0);
});

test("finish prices follow the copy's condition", () => {
  const card = { price: 10, priceFoil: 20, priceByCondition: { LP: 7 } } as unknown as PlayingCard;
  assert.equal(cardFinishPricesFor(card, "tcgplayer").regular, 10);
  assert.equal(cardFinishPricesFor(card, "tcgplayer", "LP").regular, 7);
});
