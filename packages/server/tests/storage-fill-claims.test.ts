import {
  assignStoragePlanLocations,
  claimedLocationBesideOtherBins,
  buildStoragePlanRows,
  isSameStoragePlan,
  storagePlanBinAssignmentsFor,
  toggleStoragePlanBin,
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
  const assigned = assignStoragePlanLocations({ a: [1], b: [2] }, ["b", "c"], [3, 1]);
  assert.deepEqual(assigned, { a: [1], b: [1, 3], c: [1, 3] });
  assert.deepEqual(assignStoragePlanLocations(assigned, ["a"], []), { b: [1, 3], c: [1, 3] });
  assert.deepEqual(storagePlanBinAssignmentsFor(["a", "d"], assigned), { a: [1] });
  assert.deepEqual(toggleStoragePlanBin([2], 1), [1, 2]);
  assert.deepEqual(toggleStoragePlanBin([1, 2], 1), [2]);
  assert.deepEqual(toggleStoragePlanBin([1, 2], null), []);
  const plan = { fillStorageLocationGuids: ["a"], fillStorageLocationBins: { a: [1] } };
  assert.equal(isSameStoragePlan(plan, { fillStorageLocationGuids: ["a"] }), false);
  assert.equal(isSameStoragePlan(plan, { ...plan, fillStorageLocationBins: { a: [1], gone: [2] } }), true);
  const rows = buildStoragePlanRows(["a", "b"], [{ guid: "a", name: "A" }, { guid: "b", name: "B" }] as never, [], { a: [4, 5] });
  assert.deepEqual(rows.map((row) => row.assignedBinNumbers), [[4, 5], []]);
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
  await tx.update(binSets).set({ fillStorageLocationBins: { [first]: 3, [second]: [3] } });
  assert.deepEqual(await claimsNow(), [third, null, first]);
  await tx.update(binSets).set({ fillStorageLocationBins: { [first]: [1, 2, 3] } });
  assert.deepEqual(await claimsNow(), [first, first, first]);
  await tx.update(binSets).set({ fillStorageLocationBins: {} });
  assert.deepEqual(await claimsNow(), [first, second, third]);
  await client.close();
});

test("bins sharing a location fill it together, and an emptied bin moves on when the rest is taken", () => {
  const shared = { 1: [1, 2] };
  assert.deepEqual(claimsOf([bin(1), bin(2)], [location(1), location(2)], shared), [1, 1]);
  const withCards = [
    { ...bin(1, 1), cardCount: 0 },
    { ...bin(2, 1), cardCount: 60 },
  ];
  assert.deepEqual(claimsOf(withCards, [location(1, 40), location(2)], shared), [2, 1]);
  assert.deepEqual(claimsOf(withCards, [location(1, 30), location(2)], shared), [1, 1]);
});

test("the room left in a shared location excludes cards waiting in the other bins", () => {
  const claimed = { guid: "l1", name: "L1", capacity: 100, remainingSlots: 90, batchSize: null, usedSlots: 10 };
  const configs = [1, 2, 3].map((binNumber) => ({
    binNumber,
    claimedStorageLocation: binNumber === 3 ? { ...claimed, guid: "l3" } : claimed,
  }));
  const stackOf = (binNumber: number) => ({ cardCount: binNumber * 20, storageBatchStarts: [] });
  assert.equal(claimedLocationBesideOtherBins(configs[0], configs, stackOf)?.remainingSlots, 50);
  assert.equal(claimedLocationBesideOtherBins(configs[1], configs, stackOf)?.remainingSlots, 70);
  assert.equal(claimedLocationBesideOtherBins(configs[2], configs, stackOf)?.remainingSlots, 90);
});
