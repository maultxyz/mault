import assert from "node:assert/strict";
import { test } from "node:test";
import {
  availableCardFinishes,
  cardFinishPricesFor,
  correctedScanFoilType,
  isScanFoilFinishUncertain,
  resolveScanFoilType,
  savedCardFinish,
  type FoilDetection,
  type PlayingCard,
  type ScanFoilTypeInput,
} from "@magic-vault/shared";

const detectedFoil: FoilDetection = { method: "nudge", foilScore: 0.08, isFoilDetected: true };
const notFoil: FoilDetection = { method: "nudge", foilScore: 0.001, isFoilDetected: false };
const card = { id: "a", name: "Card" } as PlayingCard;

function resolve(overrides: Partial<ScanFoilTypeInput>): string | null {
  return resolveScanFoilType({
    card,
    sessionFoilType: null,
    foilDetection: null,
    fallbackFoilTypes: ["Traditional"],
    gameKey: null,
    isNudgeFoilDetectionEnabled: true,
    isFoilStarDetectionEnabled: true,
    ...overrides,
  });
}

test("the scanner's foil setting wins over detection", () => {
  assert.equal(resolve({ sessionFoilType: "Etched", foilDetection: notFoil }), "Etched");
  assert.equal(resolve({}), null);
  assert.equal(resolve({ foilDetection: notFoil }), null);
});

test("foil-only printings keep their finish whatever detection says", () => {
  const foilOnly = { ...card, foilOnlyFoilType: "Holo" } as PlayingCard;
  assert.equal(
    resolve({ card: foilOnly, foilDetection: notFoil, fallbackFoilTypes: ["Holo"] }),
    "Holo",
  );
  assert.equal(
    resolve({
      card: foilOnly,
      fallbackFoilTypes: ["Holo"],
      isNudgeFoilDetectionEnabled: false,
      isFoilStarDetectionEnabled: false,
    }),
    "Holo",
  );
});

test("a detected foil uses the card's finish family, then the game's", () => {
  assert.equal(resolve({ foilDetection: detectedFoil }), "Traditional");
  const reverseOnly = { ...card, foilTypes: ["Reverse Holo"] } as PlayingCard;
  assert.equal(
    resolve({
      card: reverseOnly,
      foilDetection: detectedFoil,
      fallbackFoilTypes: ["Holo", "Reverse Holo"],
    }),
    "Reverse Holo",
  );
});

test("a detected foil in a game without finishes is saved as plain foil", () => {
  assert.equal(resolve({ foilDetection: detectedFoil, fallbackFoilTypes: [] }), "Foil");
});

test("a printed foil star counts as a detected foil", () => {
  assert.equal(resolve({ printedFoilMarker: { marker: "star" } }), "Traditional");
  assert.equal(resolve({ foilDetection: notFoil, printedFoilMarker: { marker: "dot" } }), null);
  assert.equal(
    resolve({ sessionFoilType: "Etched", printedFoilMarker: { marker: "star" } }),
    "Etched",
  );
});

test("a lighting detection only counts while the lighting check is on, never through the nudge setting", () => {
  const lightingFoil: FoilDetection = { method: "lighting", foilScore: 0.06, isFoilDetected: true };
  assert.equal(resolve({ foilDetection: lightingFoil }), null);
  assert.equal(
    resolve({
      foilDetection: lightingFoil,
      isNudgeFoilDetectionEnabled: false,
      isLightingFoilDetectionEnabled: true,
    }),
    "Traditional",
  );
  assert.equal(
    resolve({ foilDetection: detectedFoil, isNudgeFoilDetectionEnabled: false, isLightingFoilDetectionEnabled: true }),
    null,
  );
});

test("a glint detection only counts while the glint check is on", () => {
  const glintFoil: FoilDetection = { method: "glint", foilScore: 0.002, isFoilDetected: true };
  assert.equal(resolve({ foilDetection: glintFoil }), null);
  assert.equal(
    resolve({
      foilDetection: glintFoil,
      isNudgeFoilDetectionEnabled: false,
      isGlintFoilDetectionEnabled: true,
    }),
    "Traditional",
  );
});

test("an unsure lighting result marks the card for review only when its finish depends on it", () => {
  const unsure: FoilDetection = { method: "lighting", isFoilDetected: false, isFoilUncertain: true, decidedBy: "lighting" };
  const base = { card, sessionFoilType: null, foilDetection: unsure, isLightingFoilDetectionEnabled: true };
  assert.equal(isScanFoilFinishUncertain(base), true);
  assert.equal(isScanFoilFinishUncertain({ ...base, isLightingFoilDetectionEnabled: false }), false);
  assert.equal(isScanFoilFinishUncertain({ ...base, sessionFoilType: "Etched" }), false);
  assert.equal(isScanFoilFinishUncertain({ ...base, card: { ...card, foilOnlyFoilType: "Holo" } as PlayingCard }), false);
  assert.equal(isScanFoilFinishUncertain({ ...base, card: { ...card, hasNoFoilPrinting: true } as PlayingCard }), false);
  assert.equal(isScanFoilFinishUncertain({ ...base, foilDetection: { ...unsure, method: "nudge" } }), false);
});

test("the nudge and the printed star each only count while their own setting is on", () => {
  assert.equal(
    resolve({ foilDetection: detectedFoil, isNudgeFoilDetectionEnabled: false }),
    null,
  );
  assert.equal(
    resolve({ printedFoilMarker: { marker: "star" }, isFoilStarDetectionEnabled: false }),
    null,
  );
  assert.equal(
    resolve({
      foilDetection: detectedFoil,
      printedFoilMarker: { marker: "star" },
      isNudgeFoilDetectionEnabled: false,
    }),
    "Traditional",
  );
  assert.equal(
    resolve({
      foilDetection: detectedFoil,
      printedFoilMarker: { marker: "star" },
      isFoilStarDetectionEnabled: false,
    }),
    "Traditional",
  );
  assert.equal(
    resolve({
      sessionFoilType: "Etched",
      isNudgeFoilDetectionEnabled: false,
      isFoilStarDetectionEnabled: false,
    }),
    "Etched",
  );
});

test("a printing that has no foil version is never detected as foil", () => {
  const nonFoilOnly = { ...card, hasNoFoilPrinting: true } as PlayingCard;
  assert.equal(
    resolve({
      card: nonFoilOnly,
      foilDetection: detectedFoil,
      printedFoilMarker: { marker: "star" },
    }),
    null,
  );
});

test("a detected Magic foil is saved as the plain foil, not the first finish in the game's list", () => {
  assert.equal(
    resolve({
      gameKey: "mtg",
      fallbackFoilTypes: ["Evergreen", "Traditional", "Etched"],
      printedFoilMarker: { marker: "star" },
    }),
    "Traditional",
  );
});

test("correcting to a foil-only printing switches a non-foil scan to that finish", () => {
  const foilOnly = { ...card, foilOnlyFoilType: "Traditional" } as PlayingCard;
  assert.equal(correctedScanFoilType(foilOnly, { isFoil: false, foilType: null }, "mtg"), "Traditional");
  assert.equal(correctedScanFoilType(card, { isFoil: false, foilType: null }, "mtg"), null);
  assert.equal(correctedScanFoilType(card, { isFoil: true, foilType: "Etched" }, "mtg"), "Etched");
  const nonFoilOnly = { ...card, hasNoFoilPrinting: true } as PlayingCard;
  assert.equal(correctedScanFoilType(nonFoilOnly, { isFoil: true, foilType: "Etched" }, "mtg"), null);
});

test("correcting to a foil-only treatment printing takes its finish over one it lacks", () => {
  const surge = { ...card, foilOnlyFoilType: "Surge" } as PlayingCard;
  assert.equal(correctedScanFoilType(surge, { isFoil: true, foilType: "Traditional" }, "mtg"), "Surge");
  assert.equal(correctedScanFoilType(surge, { isFoil: true }, "mtg"), "Surge");
  assert.equal(correctedScanFoilType(surge, { isFoil: false }, "mtg"), "Surge");
  const traditional = { ...card, foilOnlyFoilType: "Traditional" } as PlayingCard;
  assert.equal(correctedScanFoilType(traditional, { isFoil: true, foilType: "Surge" }, "mtg"), "Traditional");
  const holoWithReverse = {
    ...card,
    foilOnlyFoilType: "Holofoil",
    foilTypes: ["Holofoil", "Reverse Holofoil"],
  } as PlayingCard;
  assert.equal(
    correctedScanFoilType(holoWithReverse, { isFoil: true, foilType: "Reverse Holofoil" }, "pokemon"),
    "Reverse Holofoil",
  );
});

test("printing tables list every finish a printing comes in", () => {
  assert.deepEqual(availableCardFinishes(card, "mtg"), [
    { isFoil: false, foilType: null },
    { isFoil: true, foilType: "Traditional" },
  ]);
  const surge = { ...card, foilOnlyFoilType: "Surge" } as PlayingCard;
  assert.deepEqual(availableCardFinishes(surge, "mtg"), [{ isFoil: true, foilType: "Surge" }]);
  const pokemon = { ...card, foilTypes: ["Holofoil", "Reverse Holofoil"] } as PlayingCard;
  assert.deepEqual(availableCardFinishes(pokemon, "pokemon"), [
    { isFoil: false, foilType: null },
    { isFoil: true, foilType: "Holofoil" },
    { isFoil: true, foilType: "Reverse Holofoil" },
  ]);
  const nonFoilOnly = { ...card, hasNoFoilPrinting: true } as PlayingCard;
  assert.deepEqual(availableCardFinishes(nonFoilOnly, "mtg"), [{ isFoil: false, foilType: null }]);
});

test("search results show the finish a card will save with", () => {
  const foilOnly = { ...card, foilOnlyFoilType: "Traditional", gameKey: "mtg" } as PlayingCard;
  assert.deepEqual(savedCardFinish(foilOnly), { isFoil: true, foilType: "Traditional" });
  assert.deepEqual(savedCardFinish(card), { isFoil: false, foilType: null });
  assert.deepEqual(savedCardFinish({ ...card, gameKey: "mtg" } as PlayingCard, true), { isFoil: true, foilType: "Traditional" });
});

test("add and correct pickers show each finish's own price, never one standing in for the other", () => {
  const both = { ...card, gameKey: "mtg", price: 3.71, priceFoil: 3.81 } as PlayingCard;
  assert.deepEqual(cardFinishPricesFor(both, "tcgplayer"), { regular: 3.71, foil: 3.81 });
  const foilOnly = { ...both, price: null, priceFoil: 5.28, foilOnlyFoilType: "Traditional" } as PlayingCard;
  assert.deepEqual(cardFinishPricesFor(foilOnly, "tcgplayer"), { regular: null, foil: 5.28 });
  const nonFoilOnly = { ...both, priceFoil: null, hasNoFoilPrinting: true } as PlayingCard;
  assert.deepEqual(cardFinishPricesFor(nonFoilOnly, "tcgplayer"), { regular: 3.71, foil: null });
  const noFoilPrice = { ...both, priceFoil: null } as PlayingCard;
  assert.deepEqual(cardFinishPricesFor(noFoilPrice, "tcgplayer"), { regular: 3.71, foil: null });
});
