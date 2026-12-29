import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import type { PoolClient } from "pg";
import {
  appBootstrapPool,
  backgroundLoadPool,
  backgroundWorkPool,
  pool,
  singleStatementPool,
  storedSnapshotPool,
} from "../src/db";

test("losing a database connection never ends the process, idle or in use", (t) => {
  const logged = t.mock.method(console, "error", () => undefined);
  const pools = [
    appBootstrapPool,
    backgroundLoadPool,
    backgroundWorkPool,
    pool,
    singleStatementPool,
    storedSnapshotPool,
  ];
  for (const databasePool of pools) {
    const client = new EventEmitter() as PoolClient;
    databasePool.emit("connect", client);
    assert.doesNotThrow(() => client.emit("error", new Error("Connection terminated unexpectedly")));
    assert.doesNotThrow(() => databasePool.emit("error", new Error("Connection terminated unexpectedly"), client));
  }
  assert.equal(logged.mock.callCount(), pools.length);
});
