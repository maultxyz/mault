import assert from "node:assert/strict";
import { test } from "node:test";
import type { PlayingCardWithDistance, ScannedCard } from "@magic-vault/shared";
import {
  manapoolCopiesMissingFromInventory,
  manapoolListingKey,
  manapoolListingsWithChangedPrices,
  manapoolInventoryUpdate,
  manapoolListedQuantities,
  planManapoolListings,
  planManapoolRemovals,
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
    copy("etched", { isFoil: true, foilType: "Etched" }),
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

test("lists etched foils by Scryfall id, apart from the same card's regular foils", () => {
  const plan = planManapoolListings([
    copy("etched", { isFoil: true, foilType: "Etched" }),
    copy("etchedOnly", { isFoil: true, condition: "LP" }, { foilOnlyFoilType: "Etched" }),
    copy("traditional", { isFoil: true, foilType: "Traditional" }),
    copy("japanese", { isFoil: true, foilType: "Etched", language: "ja" }),
  ]);
  assert.deepEqual(
    plan.listings.map((listing) => [listing.cardIds[0], listing.finishId, listing.idKind, listing.productId]),
    [
      ["etched", "EF", "scryfall_id", SCRYFALL_ID],
      ["etchedOnly", "EF", "scryfall_id", SCRYFALL_ID],
      ["traditional", "FO", "tcgplayer_id", "4841"],
      ["japanese", "EF", "tcgplayer_id", "4841"],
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

test("listed copies Mana Pool no longer has are picked newest listing first", () => {
  const listed = (scanId: string, listedAt: string, overrides: Record<string, unknown> = {}) =>
    ({
      scanId,
      isFoil: false,
      condition: "NM",
      language: "en",
      marketplaceListings: { manapool: listedAt },
      card: { id: SCRYFALL_ID, lang: "en", tcgplayerId: "4841" },
      ...overrides,
    }) as unknown as Parameters<typeof manapoolCopiesMissingFromInventory>[0][number];
  const key = manapoolListingKey("tcgplayer_id", "4841", "EN", "NF", "NM");
  const cards = [
    listed("a", "2026-12-01T00:00:00Z"),
    listed("b", "2026-12-03T00:00:00Z"),
    listed("c", "2026-12-02T00:00:00Z"),
    listed("d", "2026-12-01T00:00:00Z", { language: "xx" }),
  ];
  assert.deepEqual(manapoolCopiesMissingFromInventory(cards, new Map([[key, 1]])), ["b", "c"]);
  assert.deepEqual(manapoolCopiesMissingFromInventory(cards, new Map([[key, 5]])), []);
  assert.deepEqual(manapoolCopiesMissingFromInventory(cards, new Map()), ["b", "c", "a"]);
});

test("removing copies lowers Mana Pool's quantity and keeps prices", () => {
  const listed = (scanId: string, overrides: Record<string, unknown> = {}) =>
    ({
      scanId,
      isFoil: false,
      condition: "NM",
      language: "en",
      card: { id: SCRYFALL_ID, lang: "en", tcgplayerId: "4841" },
      ...overrides,
    }) as unknown as ScannedCard;
  const key = manapoolListingKey("tcgplayer_id", "4841", "EN", "NF", "NM");
  const plan = planManapoolRemovals(
    [listed("a"), listed("b"), listed("c", { isFoil: true }), listed("d", { language: "xx" })],
    new Map([[key, 3]]),
  );
  assert.deepEqual(plan.alreadyGoneCardIds, ["c"]);
  assert.equal(plan.changes.length, 1);
  assert.deepEqual(plan.changes[0]!.cardIds, ["a", "b"]);
  assert.equal(plan.changes[0]!.item.quantity, 1);
  assert.equal(plan.changes[0]!.item.price_cents, null);
  assert.equal(planManapoolRemovals([listed("a"), listed("b")], new Map([[key, 1]])).changes[0]!.item.quantity, 0);
});

test("Mana Pool price updates send only listings whose sent price differs", () => {
  const listing = (key: string, priceCents: number, cardIds: string[]) =>
    ({ key, priceCents, cardIds }) as unknown as Parameters<typeof manapoolListingsWithChangedPrices>[0][number];
  const listings = [listing("same", 500, ["a", "b"]), listing("moved", 700, ["c"]), listing("unknown", 300, ["d"])];
  const sentPrices = new Map<string, number | null>([
    ["a", 5],
    ["b", 5.001],
    ["c", 6.5],
    ["d", null],
  ]);
  assert.deepEqual(
    manapoolListingsWithChangedPrices(listings, sentPrices).map((changed) => changed.key),
    ["moved", "unknown"],
  );
});

test("lists a token copy with a chosen back under its pair's product, apart from the single token", () => {
  const tokenBacks = [{ name: "Spirit", tcgplayerProductId: 501 }];
  const plan = planManapoolListings([
    copy("pair", { stamp: "Spirit" }, { tokenBacks }),
    copy("pairFoil", { stamp: "Spirit", isFoil: true }, { tokenBacks }),
    copy("single", {}, { tokenBacks }),
    copy("unknownBack", { stamp: "Zombie" }, { tokenBacks }),
  ]);
  assert.deepEqual(
    plan.listings.map((listing) => [listing.cardIds.join(), listing.idKind, listing.productId, listing.finishId]),
    [
      ["pair", "tcgplayer_id", "501", "NF"],
      ["pairFoil", "tcgplayer_id", "501", "FO"],
      ["single", "tcgplayer_id", "4841", "NF"],
    ],
  );
  assert.deepEqual(plan.skipped, [{ reason: "noProduct", count: 1 }]);
});
