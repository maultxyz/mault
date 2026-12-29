import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_CARD_FILTERS } from "@magic-vault/shared";
import {
  STORED_SNAPSHOT_MAX_AGE_MS,
  STORED_SNAPSHOT_MINIMUM_MS_BETWEEN_REFRESHES,
  STORED_SNAPSHOT_STALE_WAIT_MS,
} from "../src/lib/constants/stored-snapshots";
import type {
  StoredSnapshot,
  StoredSnapshotSource,
} from "../src/lib/interfaces/stored-snapshots";
import {
  readStoredSnapshot,
  storedSnapshotIsFresh,
  storedSnapshotRefreshSpacingMs,
} from "../src/lib/stored-snapshots";
import { isUnfilteredCardsQuery } from "../src/routes/collections/cards-query";

const stored: StoredSnapshot<string> = {
  payload: "stored",
  pricingKey: "pricing",
  staleKey: "2026-11-20",
  computeStartedAt: "2026-11-20T10:00:00.000000Z",
  computeDurationMs: 40,
  ageMs: 1_000,
  isDirty: false,
};

function sourceFor(
  stateKey: string,
  storedSnapshot: StoredSnapshot<string> | null,
  overrides: Partial<StoredSnapshotSource<string>> = {},
) {
  const calls = { clearDirtyMarks: 0, compute: 0, store: 0, markDirty: 0 };
  const source: StoredSnapshotSource<string> = {
    stateKey,
    pricingKey: "pricing",
    staleKey: "2026-11-20",
    loadStored: async () => storedSnapshot,
    clearDirtyMarks: async () => {
      calls.clearDirtyMarks += 1;
      return "2026-11-20T11:00:00.000000Z";
    },
    markDirty: async () => {
      calls.markDirty += 1;
    },
    compute: async () => {
      calls.compute += 1;
      return "computed";
    },
    store: async () => {
      calls.store += 1;
    },
    ...overrides,
  };
  return { source, calls };
}

test("stored stats: fresh only while clean, recent, priced the same way and from the same day", () => {
  assert.equal(storedSnapshotIsFresh(stored, "pricing", "2026-11-20"), true);
  assert.equal(storedSnapshotIsFresh({ ...stored, isDirty: true }, "pricing", "2026-11-20"), false);
  assert.equal(storedSnapshotIsFresh(stored, "other pricing", "2026-11-20"), false);
  assert.equal(storedSnapshotIsFresh(stored, "pricing", "2026-11-21"), false);
  assert.equal(
    storedSnapshotIsFresh({ ...stored, ageMs: STORED_SNAPSHOT_MAX_AGE_MS }, "pricing", "2026-11-20"),
    false,
  );
});

test("stored stats: slow refreshes are spaced further apart", () => {
  assert.equal(storedSnapshotRefreshSpacingMs(40), STORED_SNAPSHOT_MINIMUM_MS_BETWEEN_REFRESHES);
  assert.equal(storedSnapshotRefreshSpacingMs(10_000), 100_000);
});

test("stored stats: a fresh snapshot is served without computing", async () => {
  const { source, calls } = sourceFor("fresh", stored);
  const read = await readStoredSnapshot(source);
  assert.deepEqual(read, { payload: "stored", version: stored.computeStartedAt, isRefreshing: false });
  assert.equal(calls.compute, 0);
});

test("stored stats: a missing snapshot is computed, stored and returned", async () => {
  const { source, calls } = sourceFor("missing", null);
  const read = await readStoredSnapshot(source);
  assert.deepEqual(read, { payload: "computed", version: "2026-11-20T11:00:00.000000Z", isRefreshing: false });
  assert.deepEqual(calls, { clearDirtyMarks: 1, compute: 1, store: 1, markDirty: 0 });
});

test("stored stats: a snapshot priced differently is never served", async () => {
  const { source, calls } = sourceFor("repriced", { ...stored, pricingKey: "old pricing" });
  const read = await readStoredSnapshot(source);
  assert.equal(read.payload, "computed");
  assert.equal(calls.compute, 1);
});

test("stored stats: a dirty snapshot is refreshed in time when the refresh is quick", async () => {
  const { source, calls } = sourceFor("dirty-quick", { ...stored, isDirty: true });
  const read = await readStoredSnapshot(source);
  assert.deepEqual(read, { payload: "computed", version: "2026-11-20T11:00:00.000000Z", isRefreshing: false });
  assert.equal(calls.store, 1);
});

test("stored stats: a slow refresh serves the stale snapshot and is not started twice", async () => {
  let finishCompute: (value: string) => void = () => {};
  const { source, calls } = sourceFor(
    "dirty-slow",
    { ...stored, isDirty: true },
    {
      compute: () =>
        new Promise<string>((resolve) => {
          calls.compute += 1;
          finishCompute = resolve;
        }),
    },
  );
  const [first, second] = await Promise.all([
    readStoredSnapshot(source),
    readStoredSnapshot(source),
  ]);
  assert.deepEqual(first, { payload: "stored", version: stored.computeStartedAt, isRefreshing: true });
  assert.deepEqual(second, first);
  assert.equal(calls.compute, 1);
  finishCompute("computed");
});

test("stored stats: a failed refresh marks the snapshot dirty again and keeps serving it", async () => {
  const { source, calls } = sourceFor(
    "dirty-failing",
    { ...stored, isDirty: true },
    {
      compute: async () => {
        throw new Error("compute failed");
      },
    },
  );
  const read = await readStoredSnapshot(source);
  assert.deepEqual(read, { payload: "stored", version: stored.computeStartedAt, isRefreshing: false });
  assert.equal(calls.markDirty, 1);
  assert.equal(calls.store, 0);
});

test("stored stats: a failed refresh is not retried by the next read", async () => {
  const { source, calls } = sourceFor(
    "dirty-failing-retry",
    { ...stored, isDirty: true },
    {
      compute: async () => {
        calls.compute += 1;
        throw new Error("compute failed");
      },
    },
  );
  await readStoredSnapshot(source);
  const second = await readStoredSnapshot(source);
  assert.equal(second.isRefreshing, false);
  assert.equal(calls.compute, 1);
});

test("stored stats: a failed repricing is not retried by the next read and serves the pending payload", async () => {
  const { source, calls } = sourceFor("repriced-failing", null, {
    compute: async () => {
      calls.compute += 1;
      throw new Error("compute failed");
    },
    pendingPayload: async () => "pending",
  });
  await readStoredSnapshot(source);
  const second = await readStoredSnapshot(source);
  assert.equal(second.payload, "pending");
  assert.equal(second.isRefreshing, false);
  assert.equal(calls.compute, 1);
});

test("stored stats: reads during one repricing share a single pending payload", async () => {
  let pendingLoads = 0;
  const { source } = sourceFor("repriced-pending-shared", null, {
    compute: async () => {
      throw new Error("compute failed");
    },
    pendingPayload: async () => {
      pendingLoads += 1;
      return "pending";
    },
  });
  await readStoredSnapshot(source);
  await readStoredSnapshot(source);
  const third = await readStoredSnapshot(source);
  assert.equal(third.payload, "pending");
  assert.equal(pendingLoads, 1);
});

test("stored stats: a stale snapshot waiting for its refresh spacing is not reported as refreshing", async () => {
  const { source, calls } = sourceFor("dirty-spaced", { ...stored, isDirty: true });
  await readStoredSnapshot(source);
  const second = await readStoredSnapshot(source);
  assert.deepEqual(second, { payload: "stored", version: stored.computeStartedAt, isRefreshing: false });
  assert.equal(calls.compute, 1);
});

test("stored stats: a stored refresh is announced once", async () => {
  let announcements = 0;
  const { source } = sourceFor("announced", null, {
    onStored: () => {
      announcements += 1;
    },
  });
  await readStoredSnapshot(source);
  assert.equal(announcements, 1);
});

test("stored stats: stats are still returned, unstored, when dirty marks cannot be cleared", async () => {
  const { source, calls } = sourceFor("lock-timeout", null, {
    clearDirtyMarks: async () => {
      throw new Error("lock timeout");
    },
  });
  const read = await readStoredSnapshot(source);
  assert.equal(read.payload, "computed");
  assert.equal(calls.store, 0);
});

test("stored stats: a slow repricing serves the pending payload built from the previous snapshot", async () => {
  let finishCompute: (value: string) => void = () => {};
  const pendingFrom: (string | null)[] = [];
  const { source, calls } = sourceFor(
    "repriced-slow",
    { ...stored, pricingKey: "old pricing" },
    {
      compute: () =>
        new Promise<string>((resolve) => {
          calls.compute += 1;
          finishCompute = resolve;
        }),
      pendingPayload: async (previous) => {
        pendingFrom.push(previous);
        return "pending";
      },
    },
  );
  const read = await readStoredSnapshot(source);
  assert.equal(read.payload, "pending");
  assert.equal(read.isRefreshing, true);
  assert.match(read.version, /^pending:/);
  assert.deepEqual(pendingFrom, ["stored"]);
  assert.equal(calls.compute, 1);
  finishCompute("computed");
});

test("stored stats: a quick repricing is returned instead of the pending payload", async () => {
  const { source } = sourceFor("repriced-quick", null, { pendingPayload: async () => "pending" });
  const read = await readStoredSnapshot(source);
  assert.equal(read.payload, "computed");
  assert.equal(read.isRefreshing, false);
});

test("stored stats: a stale snapshot is served at once when the source does not wait", async () => {
  const { source, calls } = sourceFor("dirty-no-wait", { ...stored, isDirty: true }, { servesStaleWithoutWaiting: true });
  const read = await readStoredSnapshot(source);
  assert.deepEqual(read, { payload: "stored", version: stored.computeStartedAt, isRefreshing: true });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls.compute, 1);
});

test("stored stats: a stale snapshot whose last compute outlasted the wait is served at once", async () => {
  const { source, calls } = sourceFor("dirty-known-slow", {
    ...stored,
    isDirty: true,
    computeDurationMs: STORED_SNAPSHOT_STALE_WAIT_MS,
  });
  const read = await readStoredSnapshot(source);
  assert.deepEqual(read, { payload: "stored", version: stored.computeStartedAt, isRefreshing: true });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls.compute, 1);
});

test("stored stats: only an unfiltered query reads the stored collection snapshot", () => {
  const unfiltered = { search: "", sort: "name", filters: EMPTY_CARD_FILTERS, grouped: true, unreviewed: false };
  assert.equal(isUnfilteredCardsQuery(unfiltered), true);
  assert.equal(isUnfilteredCardsQuery({ ...unfiltered, search: "bolt" }), false);
  assert.equal(isUnfilteredCardsQuery({ ...unfiltered, unreviewed: true }), false);
  assert.equal(
    isUnfilteredCardsQuery({ ...unfiltered, filters: { ...EMPTY_CARD_FILTERS, sets: ["mkm"] } }),
    false,
  );
  assert.equal(
    isUnfilteredCardsQuery({ ...unfiltered, filters: { ...EMPTY_CARD_FILTERS, exportStatus: "notExported" } }),
    false,
  );
});
