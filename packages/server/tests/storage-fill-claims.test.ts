import {
  assignStoragePlanLocations,
  buildStoragePlanRows,
  isSameStoragePlan,
  storagePlanBinAssignmentsFor,
} from "@magic-vault/shared";
import assert from "node:assert/strict";
import { test } from "node:test";
import { binSets, bins, collectionCards, storageLocations } from "../src/db/schema";
import { planFillClaims, reclaimFillLocations } from "../src/lib/storage-fill-claims";
import { createSchemaDatabase } from "./fixtures/schema-database";

const location = (id: number, usedSlots = 0) => ({
  id,
  guid: `l${id}`,
  name: `L${id}`,
  capacity: 100,
  batchSize: null,
  usedSlots,
});
const bin = (binNumber: number, claimedStorageLocationId: number | null = null, canClaim = true) => ({
  id: binNumber * 10,
  binNumber,
  claimedStorageLocationId,
  canClaim,
});
const claimsOf = (...args: Parameters<typeof planFillClaims>) => [...planFillClaims(...args).values()];

test("without assignments bins take the next location with room and keep what they hold", () => {
  assert.deepEqual(claimsOf([bin(1), bin(2)], [location(1, 100), location(2), location(3)], {}), [2, 3]);
  assert.deepEqual(claimsOf([bin(1, 3), bin(2)], [location(2), location(3)], {}), [3, 2]);
});

test("a bin fills its own locations first and no other bin uses them", () => {
  const locations = [location(1), location(2), location(3)];
  assert.deepEqual(claimsOf([bin(1), bin(2), bin(3)], locations, { 1: 2 }), [2, 1, 3]);
  assert.deepEqual(claimsOf([bin(1), bin(2)], [location(1)], { 1: 2 }), [null, 1]);
  assert.deepEqual(claimsOf([bin(1, 1), bin(2)], locations, { 1: 2 }), [2, 1]);
});

test("a bin moves on to a shared location once its own are full, and back when one has room", () => {
  assert.deepEqual(claimsOf([bin(1, 1)], [location(1, 100), location(2)], { 1: 1 }), [2]);
  assert.deepEqual(claimsOf([bin(1, 2)], [location(1, 50), location(2)], { 1: 1 }), [1]);
  assert.deepEqual(claimsOf([bin(1, 2)], [location(1), location(2)], { 1: 1, 2: 1 }), [2]);
});

test("a location assigned to a bin that can't store stays unused", () => {
  assert.deepEqual(claimsOf([bin(1), bin(2, null, false)], [location(1), location(2)], { 1: 2 }), [2, null]);
});

test("assignments follow the locations in the plan", () => {
  const assigned = assignStoragePlanLocations({ a: 1, b: 2 }, ["b", "c"], 3);
  assert.deepEqual(assigned, { a: 1, b: 3, c: 3 });
  assert.deepEqual(assignStoragePlanLocations(assigned, ["a"], null), { b: 3, c: 3 });
  assert.deepEqual(storagePlanBinAssignmentsFor(["a", "d"], assigned), { a: 1 });
  const plan = { fillStorageLocationGuids: ["a"], fillStorageLocationBins: { a: 1 } };
  assert.equal(isSameStoragePlan(plan, { fillStorageLocationGuids: ["a"] }), false);
  assert.equal(isSameStoragePlan(plan, { ...plan, fillStorageLocationBins: { a: 1, gone: 2 } }), true);
  const rows = buildStoragePlanRows(["a", "b"], [{ guid: "a", name: "A" }, { guid: "b", name: "B" }] as never, [], { a: 4 });
  assert.deepEqual(rows.map((row) => row.assignedBinNumber), [4, null]);
});

test("saved assignments decide which location each bin claims", async () => {
  const { client, tx } = await createSchemaDatabase([binSets, bins, collectionCards, storageLocations]);
  const locations = await tx
    .insert(storageLocations)
    .values(["A1", "A2", "A3"].map((name) => ({ name, capacity: 100, orgId: "org" })))
    .returning({ id: storageLocations.id });
  const [first, second, third] = locations.map((row) => row.id);
  const [set] = await tx
    .insert(binSets)
    .values({ name: "Preset", orgId: "org", fillStorageLocationIds: [first, second, third] } as never)
    .returning({ id: binSets.id });
  await tx
    .insert(bins)
    .values([1, 2, 3].map((binNumber) => ({ binNumber, binSet: set.id, rules: {}, orgId: "org", isCatchAll: false })) as never);
  const claimsNow = async () => {
    await reclaimFillLocations(tx, set.id);
    const rows = await client.query<{ claim: number | null }>(
      "select claimed_storage_location_id as claim from bins order by bin_number",
    );
    return rows.rows.map((row) => row.claim);
  };
  assert.deepEqual(await claimsNow(), [first, second, third]);
  await tx.update(binSets).set({ fillStorageLocationBins: { [first]: 3, [second]: 3 } });
  assert.deepEqual(await claimsNow(), [third, null, first]);
  await tx.update(binSets).set({ fillStorageLocationBins: {} });
  assert.deepEqual(await claimsNow(), [third, second, first]);
  await client.close();
});
