import assert from "node:assert/strict";
import { test } from "node:test";
import type { TcgplayerHandListingItem } from "@magic-vault/shared";
import { autofillQuantityValue, classifyAutofillField, normalizeLabelText } from "../src/lib/autofill-fields";
import {
  handListingDoneCount,
  isHandListingFinished,
  isProductManagePageFor,
  nextTodoIndex,
  savedItemIndex,
  tcgplayerProductManageUrl,
  withItemStatus,
} from "../src/lib/hand-listing";
import { relativeTimeParts } from "../src/lib/i18n";
import { listingLimitStatus, sellerLevelFromPageText, wouldPassListingLimit } from "../src/lib/listing-limit";
import type { HandListing } from "../src/lib/interfaces";

function item(overrides: Partial<TcgplayerHandListingItem>): TcgplayerHandListingItem {
  return {
    skuId: "1001",
    productId: "501",
    productName: "Card",
    setName: "Set",
    number: "12",
    condition: "Near Mint",
    price: 4.5,
    marketPrice: 5,
    quantityToAdd: 1,
    cardIdsToMarkListed: [],
    status: "todo",
    ...overrides,
  };
}

function session(items: TcgplayerHandListingItem[], currentIndex = 0): HandListing {
  return { method: "checklist", mode: "listAndPrice", items, currentIndex, createdAt: "2026-11-28T00:00:00Z" };
}

test("finishing an item moves to the next open one and wraps around", () => {
  const items = [item({}), item({ status: "listed" }), item({})];
  assert.equal(nextTodoIndex(items, 0), 2);
  assert.equal(nextTodoIndex(items, 2), 0);
  const afterSkip = withItemStatus(session(items, 2), 2, "skipped");
  assert.equal(afterSkip.currentIndex, 0);
  assert.equal(afterSkip.items[2].status, "skipped");
  const finished = withItemStatus(afterSkip, 0, "listed");
  assert.equal(finished.currentIndex, 0);
  assert.equal(isHandListingFinished(finished.items), true);
  assert.equal(handListingDoneCount(finished.items), 3);
});

test("products open on their seller portal page", () => {
  assert.equal(tcgplayerProductManageUrl({ productId: "501" }), "https://store.tcgplayer.com/admin/product/manage/501");
  assert.equal(tcgplayerProductManageUrl({ productId: null }), "https://store.tcgplayer.com/admin/product/catalog");
});

test("product pages match the exact product id", () => {
  const manageUrl = "https://store.tcgplayer.com/admin/product/manage/";
  assert.equal(isProductManagePageFor({ productId: "501" }, `${manageUrl}501?OnlyMyInventory=true`), true);
  assert.equal(isProductManagePageFor({ productId: "50" }, `${manageUrl}501`), false);
  assert.equal(isProductManagePageFor({ productId: null }, "https://store.tcgplayer.com/admin/product/catalog"), false);
});

test("a save counts only when TCGplayer redirects to the catalog for the saved product soon after", () => {
  const saving = {
    ...session([item({}), item({ productId: "502" })], 1),
    savingItemIndex: 1,
    savingStartedAt: "2026-11-28T12:00:00Z",
  };
  const catalogUrl = "https://store.tcgplayer.com/admin/product/catalog?didSearch=False&productId=502&OnlyMyInventory=False&";
  const soonAfter = new Date("2026-11-28T12:00:05Z");
  assert.equal(savedItemIndex(saving, catalogUrl, soonAfter), 1);
  assert.equal(savedItemIndex(saving, catalogUrl, new Date("2026-11-28T12:05:00Z")), null);
  assert.equal(savedItemIndex(saving, catalogUrl.replace("502", "501"), soonAfter), null);
  assert.equal(savedItemIndex(saving, "https://store.tcgplayer.com/admin/product/manage/502", soonAfter), null);
  assert.equal(savedItemIndex(session([item({})]), catalogUrl, soonAfter), null);
  assert.equal(withItemStatus(saving, 1, "listed").savingItemIndex, null);
});

test("listing limits count copies from the last 24 hours against the seller level", () => {
  const now = new Date("2026-11-28T12:00:00Z");
  const log = [
    { listed_at: "2026-11-27T11:00:00Z", quantity: 50 },
    { listed_at: "2026-11-27T13:00:00Z", quantity: 60 },
    { listed_at: "2026-11-28T09:00:00Z", quantity: 30 },
  ];
  const levelOne = listingLimitStatus(log, 1, now);
  assert.deepEqual(levelOne, {
    sellerLevel: 1,
    listedQuantity: 90,
    limit: 100,
    remainingQuantity: 10,
    nextCapacityAt: "2026-11-28T13:00:00.000Z",
  });
  assert.equal(wouldPassListingLimit(levelOne, 10), false);
  assert.equal(wouldPassListingLimit(levelOne, 11), true);
  assert.equal(listingLimitStatus(log, 3, now).limit, null);
  assert.equal(wouldPassListingLimit(listingLimitStatus(log, null, now), 1000), false);
  assert.equal(sellerLevelFromPageText("Seller Level:  Level 2\nInventory Total: 1 of 500"), 2);
  assert.equal(sellerLevelFromPageText("Inventory"), null);
});

test("autofill recognises price and quantity fields", () => {
  assert.equal(classifyAutofillField("listingPrice Your Price"), "price");
  assert.equal(classifyAutofillField("Add Qty"), "addQuantity");
  assert.equal(classifyAutofillField("quantity Total Quantity"), "quantity");
  assert.equal(classifyAutofillField("search"), null);
  assert.equal(normalizeLabelText("  Near   Mint\nFoil "), "near mint foil");
});

test("stored listing ages are shown in the largest whole unit", () => {
  assert.deepEqual(relativeTimeParts(-20), [0, "minute"]);
  assert.deepEqual(relativeTimeParts(-5 * 60), [-5, "minute"]);
  assert.deepEqual(relativeTimeParts(-3 * 3600), [-3, "hour"]);
  assert.deepEqual(relativeTimeParts(-2 * 86400), [-2, "day"]);
});

test("autofill adds copies to a total quantity field", () => {
  assert.equal(autofillQuantityValue("addQuantity", "7", 2), "2");
  assert.equal(autofillQuantityValue("quantity", "7", 2), "9");
  assert.equal(autofillQuantityValue("quantity", "", 2), "2");
});
