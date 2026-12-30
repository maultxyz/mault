import assert from "node:assert/strict";
import test from "node:test";
import type { Pool, PoolClient } from "pg";
import { measurePoolWaits } from "../src/lib/server-load-log";
import { createWaitRecorder } from "../src/lib/wait-recorder";
import type { PoolConnectCallback } from "../src/lib/interfaces/server-load";

test("a wait summary starts over once it is taken", () => {
  const waits = createWaitRecorder();
  for (let waitMs = 1; waitMs <= 100; waitMs++) waits.recordWait(waitMs);
  waits.recordFailure();
  const summary = waits.takeSummary();
  assert.equal(summary.count, 100);
  assert.equal(summary.failedCount, 1);
  assert.ok(Math.abs(summary.p95Ms - 95) <= 1);
  assert.equal(summary.maxMs, 100);
  assert.deepEqual(waits.takeSummary(), { count: 0, failedCount: 0, p95Ms: 0, maxMs: 0 });
});

test("promise and callback connects are both measured and still hand over their client", async () => {
  const client = {} as PoolClient;
  const release = () => {};
  let error: Error | undefined;
  const fakePool = {
    connect(callback?: PoolConnectCallback) {
      if (callback) return void setTimeout(() => callback(error, client, release), 20);
      return new Promise((resolve, reject) => setTimeout(() => (error ? reject(error) : resolve(client)), 20));
    },
  } as unknown as Pool;
  const { pool, waits } = measurePoolWaits("fake", fakePool);

  assert.equal(await pool.connect(), client);
  const fromCallback = await new Promise((resolve) =>
    pool.connect((_error, connected, done) => resolve([connected, done])),
  );
  assert.deepEqual(fromCallback, [client, release]);
  error = new Error("timeout exceeded when trying to connect");
  await assert.rejects(pool.connect(), error);

  const summary = waits.takeSummary();
  assert.equal(summary.count, 3);
  assert.equal(summary.failedCount, 1);
  assert.ok(summary.maxMs >= 15);
});
