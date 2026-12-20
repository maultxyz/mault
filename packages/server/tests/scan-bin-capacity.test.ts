import assert from "node:assert/strict";
import { test } from "node:test";
import { computeBinCapacity, scanBinCapacity, UNLIMITED_BIN_HEIGHT } from "@magic-vault/shared";

test("chaos cap and physical capacity both constrain ordinary bins", () => {
  const chaos = { isChaosMode: true, chaosBinSize: 40 };
  assert.equal(scanBinCapacity(100, 1, chaos, { isCatchAll: false }), 40);
  assert.equal(scanBinCapacity(20, 1, chaos, { isCatchAll: false }), 20);
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, chaos, { isCatchAll: false }), 40);
});

test("catchall bins and non-chaos presets retain physical capacity", () => {
  assert.equal(scanBinCapacity(100, 1, { isChaosMode: true, chaosBinSize: 40 }, { isCatchAll: true }), 100);
  assert.equal(scanBinCapacity(100, 1, { isChaosMode: false, chaosBinSize: 40 }, { isCatchAll: false }), 100);
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, { isChaosMode: true, chaosBinSize: 40 }, { isCatchAll: true }), null);
});

test("missing height or thickness uses the same physical defaults on every scanner", () => {
  assert.equal(scanBinCapacity(null, null, null, { isCatchAll: false }), computeBinCapacity(null, null));
  assert.equal(scanBinCapacity(undefined, undefined, { isChaosMode: true, chaosBinSize: 5 }, { isCatchAll: false }), 5);
  assert.equal(scanBinCapacity(100, 1, { isChaosMode: true, chaosBinSize: null }, { isCatchAll: false }), 100);
});

test("a bin's own max cards caps it below its physical size, chaos size and on catch-all bins", () => {
  assert.equal(scanBinCapacity(100, 1, null, { isCatchAll: false, maxCards: 30 }), 30);
  assert.equal(scanBinCapacity(20, 1, null, { isCatchAll: false, maxCards: 30 }), 20);
  assert.equal(scanBinCapacity(100, 1, { isChaosMode: true, chaosBinSize: 40 }, { isCatchAll: false, maxCards: 25 }), 25);
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, null, { isCatchAll: true, maxCards: 50 }), 50);
  assert.equal(scanBinCapacity(100, 1, null, { isCatchAll: false, maxCards: null }), 100);
});

test("a claimed storage location caps the bin at the room left in that location", () => {
  const claim = (remainingSlots: number | null) => ({
    guid: "a1",
    name: "A1",
    capacity: remainingSlots == null ? null : 50,
    remainingSlots,
  });
  assert.equal(scanBinCapacity(100, 1, null, { isCatchAll: false, claimedStorageLocation: claim(5) }), 5);
  assert.equal(scanBinCapacity(100, 1, null, { isCatchAll: false, claimedStorageLocation: claim(0) }), 0);
  assert.equal(scanBinCapacity(3, 1, null, { isCatchAll: false, claimedStorageLocation: claim(5) }), 3);
  assert.equal(scanBinCapacity(100, 1, null, { isCatchAll: true, claimedStorageLocation: claim(5) }), 5);
  assert.equal(scanBinCapacity(100, 1, null, { isCatchAll: false, claimedStorageLocation: claim(null) }), 100);
  assert.equal(scanBinCapacity(100, 1, null, { isCatchAll: false, claimedStorageLocation: null }), 100);
});

test("storage batch breaks shrink the room a claimed location leaves the bin", () => {
  const claimedStorageLocation = {
    guid: "box",
    name: "Box",
    capacity: 100,
    remainingSlots: 100,
    batchSize: 10,
    usedSlots: 0,
  };
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, null, { isCatchAll: false, claimedStorageLocation }, [3]), 93);
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, null, { isCatchAll: false, claimedStorageLocation }), 100);
});

test("chaos sort fills a bin only to the end of its location's current batch", () => {
  const chaos = { isChaosMode: true, chaosBinSize: null };
  const location = (usedSlots: number, batchSize: number | null = 10) => ({
    guid: "box",
    name: "Box",
    capacity: 100,
    remainingSlots: 100 - usedSlots,
    batchSize,
    usedSlots,
  });
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, chaos, { isCatchAll: false, claimedStorageLocation: location(0) }), 10);
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, chaos, { isCatchAll: false, claimedStorageLocation: location(23) }), 7);
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, chaos, { isCatchAll: false, claimedStorageLocation: location(30) }), 10);
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, chaos, { isCatchAll: false, claimedStorageLocation: location(0) }, [4]), 4);
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, chaos, { isCatchAll: false, claimedStorageLocation: location(0, null) }), 100);
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, chaos, { isCatchAll: true, claimedStorageLocation: location(0) }), 100);
  assert.equal(scanBinCapacity(UNLIMITED_BIN_HEIGHT, 1, null, { isCatchAll: false, claimedStorageLocation: location(0) }), 100);
});
