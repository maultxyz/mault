import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canMarkPrivateInventory,
  movesCardsOutOfBusiness,
  privateInventoryErrorCode,
} from "@magic-vault/shared";

test("private inventory needs Buy and sell and the flag", () => {
  assert.equal(canMarkPrivateInventory(true, { privateInventory: true }), true);
  assert.equal(canMarkPrivateInventory(false, { privateInventory: true }), false);
  assert.equal(canMarkPrivateInventory(true, { privateInventory: false }), false);
  assert.equal(canMarkPrivateInventory(true, null), false);
});

test("only moves from public cards into a private target leave Buy and sell", () => {
  const privateHolder = { isPrivate: true };
  const publicHolder = {};
  assert.equal(movesCardsOutOfBusiness({ target: publicHolder, sourceCollections: [publicHolder] }), false);
  assert.equal(movesCardsOutOfBusiness({ target: privateHolder, sourceCollections: [publicHolder] }), true);
  assert.equal(movesCardsOutOfBusiness({ target: privateHolder, sourceCollections: [privateHolder] }), false);
  assert.equal(
    movesCardsOutOfBusiness({ target: privateHolder, sourceCollections: [privateHolder, publicHolder] }),
    true,
  );
  assert.equal(
    movesCardsOutOfBusiness({ target: privateHolder, sourceLocation: privateHolder, sourceCollections: [publicHolder] }),
    false,
  );
  assert.equal(movesCardsOutOfBusiness({ target: privateHolder, sourceCollections: [] }), true);
  assert.equal(movesCardsOutOfBusiness({ target: undefined, sourceCollections: [publicHolder] }), false);
});

test("only private inventory error codes are recognised", () => {
  assert.equal(privateInventoryErrorCode("privateCardsNeedPrivateLocation"), "privateCardsNeedPrivateLocation");
  assert.equal(privateInventoryErrorCode("locationHoldsPrivateCards"), "locationHoldsPrivateCards");
  assert.equal(privateInventoryErrorCode("storageLocationLimitReached"), null);
  assert.equal(privateInventoryErrorCode(undefined), null);
});
