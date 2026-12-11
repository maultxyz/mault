import assert from "node:assert/strict";
import { test } from "node:test";
import type { PlayingCardWithDistance, ScannedCard } from "@magic-vault/shared";
import {
  manapoolInventoryUpdate,
  manapoolListedQuantities,
  planManapoolListings,
} from "../src/lib/manapool/listings";
import type { ManapoolInventoryListItem } from "../src/lib/interfaces/manapool";

const SCRYFALL_ID = "c4643512-6071-45c4-bffc-8feec5bb094f";

function copy(scanId: string, overrides: Partial<ScannedCard> = {}, cardOverrides: Partial<PlayingCardWithDistance> = {}) {
  return {
    scanId,
    price: 5.25,
    card: {
      scanId,
      scannedAt: 0,
      condition: "NM",
      card: { id: SCRYFALL_ID, name: "Lightning Bolt", lang: "en", tcgplayerId: "4841", ...cardOverrides },
      ...overrides,
    } as ScannedCard,
  };
}

test("groups copies of one printing, finish and condition into one listing at the highest price", () => {
  const plan = planManapoolListings([copy("a"), { ...copy("b"), price: 6 }, copy("c", { condition: "LP" })]);
  assert.equal(plan.listings.length, 2);
  const nearMint = plan.listings.find((listing) => listing.conditionId === "NM");
  assert.deepEqual(nearMint?.cardIds, ["a", "b"]);
  assert.equal(nearMint?.priceCents, 600);
  assert.equal(nearMint?.idKind, "tcgplayer_id");
  assert.deepEqual(plan.skipped, []);
});

test("maps foil and etched finishes and Chinese languages", () => {
  const plan = planManapoolListings([
    copy("foil", { isFoil: true }),
    copy("etched", { isFoil: true, foilType: "etched" }),
    copy("chinese", { language: "zhs" }),
  ]);
  assert.deepEqual(
    plan.listings.map((listing) => [listing.cardIds[0], listing.finishId, listing.languageId]),
    [
      ["foil", "FO", "EN"],
      ["etched", "EF", "EN"],
      ["chinese", "NF", "CS"],
    ],
  );
});

test("falls back to the Scryfall id only for English copies and skips what cannot be listed", () => {
  const plan = planManapoolListings([
    copy("english", {}, { tcgplayerId: undefined }),
    copy("japanese", { language: "ja" }, { tcgplayerId: undefined }),
    copy("klingon", { language: "tlh" }),
    { ...copy("unpriced"), price: null },
  ]);
  assert.deepEqual(
    plan.listings.map((listing) => [listing.idKind, listing.productId]),
    [["scryfall_id", SCRYFALL_ID]],
  );
  assert.deepEqual(plan.skipped, [
    { reason: "noPrice", count: 1 },
    { reason: "noProduct", count: 1 },
    { reason: "unsupportedLanguage", count: 1 },
  ]);
});

test("adds uploaded copies to the quantity already listed on Mana Pool", () => {
  const [listing] = planManapoolListings([copy("a"), copy("b")]).listings;
  const listed: ManapoolInventoryListItem[] = [
    {
      quantity: 3,
      product: {
        single: { scryfall_id: SCRYFALL_ID, tcgplayer_id: 4841, language_id: "EN", condition_id: "NM", finish_id: "NF" },
      },
    },
  ];
  assert.deepEqual(manapoolInventoryUpdate(listing, manapoolListedQuantities(listed)), {
    tcgplayer_id: 4841,
    language_id: "EN",
    finish_id: "NF",
    condition_id: "NM",
    price_cents: 525,
    quantity: 5,
  });
  assert.equal(manapoolInventoryUpdate(listing, new Map()).quantity, 2);
});
