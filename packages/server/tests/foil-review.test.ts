import assert from "node:assert/strict";
import { test } from "node:test";
import { needsFoilReview, type FoilDetection, type PlayingCard } from "@magic-vault/shared";

const CARD = { id: "card", name: "Card" } as PlayingCard;
const UNCLEAR: FoilDetection = {
  method: "colorShift",
  foilScore: 1.05,
  isFoilDetected: true,
  isUncertain: true,
};

test("only an unclear foil reading on a card sold both ways needs a review", () => {
  assert.equal(needsFoilReview(CARD, UNCLEAR), true);
  assert.equal(needsFoilReview(CARD, { ...UNCLEAR, isUncertain: undefined }), false);
  assert.equal(needsFoilReview({ ...CARD, foilOnlyFoilType: "Holo" }, UNCLEAR), false);
  assert.equal(needsFoilReview({ ...CARD, hasNoFoilPrinting: true }, UNCLEAR), false);
  assert.equal(needsFoilReview(CARD, null), false);
  assert.equal(needsFoilReview(null, UNCLEAR), false);
});
