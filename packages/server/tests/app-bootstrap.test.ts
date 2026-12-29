import assert from "node:assert/strict";
import { test } from "node:test";
import { createAppBootstrapReader, type AppBootstrap } from "@magic-vault/shared";
import type { Transaction } from "../src/db";
import { openSharedAuthTransaction, runWithSharedAuthTransaction } from "../src/db/shared-auth-transaction";

const READ = { orgId: "org-1", sessionKey: "org-1" };

function readerWith(loadBootstrap: () => Promise<AppBootstrap | null>, now?: () => number) {
  let bootstrapLoads = 0;
  const aloneLoads: string[] = [];
  const reader = createAppBootstrapReader({
    loadBootstrap: () => {
      bootstrapLoads++;
      return loadBootstrap();
    },
    now,
  });
  const read = (path: string, overrides: Partial<typeof READ> = {}) =>
    reader({ ...READ, ...overrides, path }, async () => {
      aloneLoads.push(path);
      return "alone";
    });
  return { read, aloneLoads, bootstrapLoads: () => bootstrapLoads };
}

const loadedBootstrap = async (): Promise<AppBootstrap> => ({
  orgId: "org-1",
  responses: { "/billing": "billing", "/bins": "bins", "/devices/a/feeder": "feeder" },
});

test("shell resources share one bootstrap request, each used once", async () => {
  const { read, aloneLoads, bootstrapLoads } = readerWith(loadedBootstrap);
  assert.deepEqual(
    await Promise.all([read("/billing"), read("/bins"), read("/devices/a/feeder")]),
    ["billing", "bins", "feeder"],
  );
  assert.equal(await read("/billing"), "alone");
  assert.equal(bootstrapLoads(), 1);
  assert.deepEqual(aloneLoads, ["/billing"]);
});

test("a path outside the bootstrap, or left out of it, loads alone", async () => {
  const { read, bootstrapLoads } = readerWith(loadedBootstrap);
  assert.equal(await read("/overview"), "alone");
  assert.equal(await read("/devices/a/feeder"), "alone");
  assert.equal(bootstrapLoads(), 0);
  assert.equal(await read("/collections"), "alone");
  assert.equal(bootstrapLoads(), 1);
});

test("an old bootstrap is never used, and another organization loads its own", async () => {
  let now = 0;
  const { read, bootstrapLoads } = readerWith(loadedBootstrap, () => now);
  assert.equal(await read("/billing"), "billing");
  now = 60_000;
  assert.equal(await read("/bins"), "alone");
  assert.equal(bootstrapLoads(), 1);
  assert.equal(await read("/bins", { orgId: "org-2", sessionKey: "org-2" }), "alone");
  assert.equal(bootstrapLoads(), 2);
});

test("a server without the bootstrap falls back, a briefly unavailable one is retried later", async () => {
  const missing = readerWith(() => Promise.reject(Object.assign(new Error("404"), { status: 404 })));
  assert.equal(await missing.read("/billing"), "alone");
  const unavailable = readerWith(() => Promise.reject(Object.assign(new Error("502"), { status: 502 })));
  await assert.rejects(unavailable.read("/billing"), { status: 502 });
  assert.equal(await unavailable.read("/billing"), "alone");
});

test("a shared transaction is used only by the same claims and only while it is open", async () => {
  const tx = {} as Transaction;
  let readLater: () => Transaction | null = () => tx;
  await runWithSharedAuthTransaction(tx, "claims", async () => {
    assert.equal(openSharedAuthTransaction("claims"), tx);
    assert.equal(openSharedAuthTransaction("other claims"), null);
    const { AsyncResource } = await import("node:async_hooks");
    readLater = AsyncResource.bind(() => openSharedAuthTransaction("claims"));
  });
  assert.equal(readLater(), null);
  assert.equal(openSharedAuthTransaction("claims"), null);
});
