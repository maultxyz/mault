import assert from "node:assert/strict";
import { test } from "node:test";
import type { PlayingCard } from "@magic-vault/shared";
import {
  scryfallFoilPrintingVariants,
  scryfallFoilTreatment,
} from "../src/lib/adapters/scryfall/foil-printings";
import { scryfallAdapter } from "../src/lib/adapters/scryfall/search";
import { SCRYFALL_FOIL_TYPES_BY_PROMO_TYPE } from "../src/lib/constants/card-search";

function printing(raw: Record<string, unknown>): PlayingCard {
  return {
    raw: { set: "40k", illustration_id: "art-1", ...raw },
  } as unknown as PlayingCard;
}

const regular = printing({ finishes: ["nonfoil"], promo_types: ["universesbeyond"] });
const surge = printing({ finishes: ["foil"], promo_types: ["surgefoil", "universesbeyond"] });
const traditional = printing({ finishes: ["nonfoil", "foil"] });
const etched = printing({ finishes: ["etched"] });
const { matchesFoilType, isSameArtwork } = scryfallFoilPrintingVariants;

test("foil printings: labels map to Scryfall treatments", () => {
  assert.equal(scryfallFoilTreatment("Surge"), "surgefoil");
  assert.equal(scryfallFoilTreatment("Neon Ink"), "neonink");
  assert.equal(scryfallFoilTreatment("Step-And-Compleat"), "stepandcompleat");
  assert.equal(scryfallFoilTreatment("Silverscreen"), "silverfoil");
  assert.equal(scryfallFoilTreatment("Etched"), "etched");
  assert.equal(scryfallFoilTreatment("Traditional"), null);
});

test("foil printings: a treatment only matches the printing that has it", () => {
  assert.equal(matchesFoilType(regular, "Surge"), false);
  assert.equal(matchesFoilType(surge, "Surge"), true);
  assert.equal(matchesFoilType(traditional, "Surge"), false);
  assert.equal(matchesFoilType(etched, "Etched"), true);
  assert.equal(matchesFoilType(traditional, "Etched"), false);
});

test("foil printings: plain foil and non-foil skip special treatments", () => {
  assert.equal(matchesFoilType(traditional, "Traditional"), true);
  assert.equal(matchesFoilType(surge, "Traditional"), false);
  assert.equal(matchesFoilType(regular, null), true);
  assert.equal(matchesFoilType(surge, null), false);
});

test("foil printings: same artwork needs the same set and illustration", () => {
  assert.equal(isSameArtwork(regular, surge), true);
  assert.equal(isSameArtwork(regular, printing({ illustration_id: "art-2" })), false);
  assert.equal(isSameArtwork(regular, printing({ set: "pip" })), false);
});

test("Scryfall finishes decide whether a printing has a nonfoil copy", () => {
  const { sourceListsNonFoilPrinting } = scryfallAdapter;
  assert.equal(sourceListsNonFoilPrinting?.(traditional), true);
  assert.equal(sourceListsNonFoilPrinting?.(regular), true);
  assert.equal(sourceListsNonFoilPrinting?.(surge), false);
  assert.equal(sourceListsNonFoilPrinting?.(etched), false);
  assert.equal(sourceListsNonFoilPrinting?.({} as PlayingCard), false);
});

test("foil-only Scryfall printings carry their finish so saves default to foil", () => {
  const normalize = (finishes: string[], promo_types?: string[]) =>
    scryfallAdapter.normalizeStored(
      { id: "a", name: "Welcoming Vampire", set: "pvow", prices: {}, finishes, promo_types },
      "a",
      "en",
    )?.foilOnlyFoilType;
  assert.equal(normalize(["foil"]), "Traditional");
  assert.equal(normalize(["etched"]), "Etched");
  assert.equal(normalize(["nonfoil", "foil"]), undefined);
  assert.equal(normalize(["nonfoil"]), undefined);
  assert.equal(normalize(["foil"], ["thick", "surgefoil", "universesbeyond"]), "Surge");
  assert.equal(normalize(["foil"], ["universesbeyond"]), "Traditional");
  assert.equal(normalize(["nonfoil", "foil"], ["surgefoil"]), undefined);
});

test("every foil treatment label maps back to its Scryfall promo type", () => {
  for (const [promoType, label] of Object.entries(SCRYFALL_FOIL_TYPES_BY_PROMO_TYPE)) {
    assert.equal(scryfallFoilTreatment(label), promoType);
  }
});
