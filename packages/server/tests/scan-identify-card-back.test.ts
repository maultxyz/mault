import assert from "node:assert/strict";
import { test } from "node:test";
import {
  identifyScanImage,
  identifyScanWithConsensus,
  imageResultWithParallelText,
  type CardSearchResult,
  type ScanOrientation,
} from "@magic-vault/shared";

const cardBack = {
  success: true,
  message: "",
  data: null,
  nearestDistance: 0.12,
  diagnostics: { reason: "card_back" },
} as CardSearchResult;

const noMatch = {
  success: true,
  message: "",
  data: null,
  nearestDistance: 0.6,
  diagnostics: { reason: "too_far" },
} as CardSearchResult;

function candidate(orientation: ScanOrientation, result: CardSearchResult) {
  return { orientation, result, embedding: [1] };
}

test("a card back on the preferred orientation skips the other orientation and the text read", async () => {
  const searched: ScanOrientation[] = [];
  let textReads = 0;
  const outcome = await identifyScanImage({
    checkBothOrientations: true,
    preferredOrientation: "upright",
    ocrMode: "every-scan",
    search: async (orientation, reportImageResult) => {
      searched.push(orientation);
      reportImageResult(cardBack);
      return candidate(orientation, cardBack);
    },
    readText: async (image) => {
      textReads++;
      return { ...image, ocr: null };
    },
  });
  assert.deepEqual(searched, ["upright"]);
  assert.equal(textReads, 0);
  assert.equal(outcome.pick.result.diagnostics?.reason, "card_back");
});

test("a card back found only on the other orientation still skips the text read", async () => {
  let textReads = 0;
  const outcome = await identifyScanImage({
    checkBothOrientations: true,
    preferredOrientation: "upright",
    ocrMode: "when-unsure",
    search: async (orientation) =>
      candidate(orientation, orientation === "rotated" ? cardBack : noMatch),
    readText: async (image) => {
      textReads++;
      return { ...image, ocr: null };
    },
  });
  assert.equal(textReads, 0);
  assert.equal(outcome.pick.orientation, "rotated");
  assert.equal(outcome.pick.result.diagnostics?.reason, "card_back");
});

test("consensus stops after the first attempt that sees a card back", async () => {
  let attempts = 0;
  const outcome = await identifyScanWithConsensus(
    async () => {
      attempts++;
      return { reason: "card_back" };
    },
    () => null,
    3,
    (attempt) => attempt.reason,
  );
  assert.equal(attempts, 1);
  assert.equal(outcome.card, null);
});

test("a parallel text read is not awaited once the image search sees a card back", async () => {
  const neverEnds = new Promise<string>(() => undefined);
  const [result, text] = await imageResultWithParallelText(
    Promise.resolve(cardBack),
    neverEnds,
  );
  assert.equal(result, cardBack);
  assert.equal(text, undefined);
});
