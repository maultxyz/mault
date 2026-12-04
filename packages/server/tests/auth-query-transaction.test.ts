import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { sql } from "drizzle-orm";
import pg from "pg";
import { authQuery, pool } from "../src/db";

const previousAuthProvider = process.env.AUTH_PROVIDER;

before(() => {
  process.env.AUTH_PROVIDER = "local";
});

after(() => {
  if (previousAuthProvider === undefined) delete process.env.AUTH_PROVIDER;
  else process.env.AUTH_PROVIDER = previousAuthProvider;
});

function createFakeClient(failingQueryText: string | null = null) {
  const queries: string[] = [];
  const releases: (Error | undefined)[] = [];
  const client = {
    escapeLiteral: pg.Client.prototype.escapeLiteral,
    async query(config: string | { text: string }) {
      const text = typeof config === "string" ? config : config.text;
      queries.push(text);
      if (text === failingQueryText) throw new Error(`failed: ${text}`);
      return { rows: [], rowCount: 0, fields: [], command: "SELECT" };
    },
    release(error?: Error) {
      releases.push(error);
    },
  };
  return { client, queries, releases };
}

test("authQuery sends BEGIN and the claims in one query, then commits", async (t) => {
  const { client, queries, releases } = createFakeClient();
  t.mock.method(pool, "connect", async () => client);
  const result = await authQuery(
    JSON.stringify({ sub: "user'1", org_id: "org" }),
    async (tx) => {
      await tx.execute(sql`SELECT 1`);
      await tx.transaction(async (nested) => {
        await nested.execute(sql`SELECT 2`);
      });
      return "done";
    },
    { lock_timeout: "500" },
  );
  assert.equal(result, "done");
  assert.match(queries[0]!, /^BEGIN; SELECT set_config\('request\.jwt\.claims', '\{"sub":"user''1","org_id":"org"\}', true\), set_config\('role', 'authenticated', true\)/);
  assert.match(queries[0]!, /set_config\('statement_timeout', '\d+', true\)/);
  assert.match(queries[0]!, /set_config\('lock_timeout', '500', true\)/);
  assert.deepEqual(queries.slice(1), ["SELECT 1", "savepoint sp1", "SELECT 2", "release savepoint sp1", "COMMIT"]);
  assert.deepEqual(releases, [undefined]);
});

test("authQuery rolls back and rethrows the callback error", async (t) => {
  const { client, queries, releases } = createFakeClient();
  t.mock.method(pool, "connect", async () => client);
  await assert.rejects(
    authQuery("{}", async () => {
      throw new Error("callback failed");
    }),
    /callback failed/,
  );
  assert.equal(queries.at(-1), "ROLLBACK");
  assert.deepEqual(releases, [undefined]);
});

test("authQuery discards the connection when the rollback fails", async (t) => {
  const { client, releases } = createFakeClient("ROLLBACK");
  t.mock.method(pool, "connect", async () => client);
  await assert.rejects(
    authQuery("{}", async () => {
      throw new Error("callback failed");
    }),
    /callback failed/,
  );
  assert.equal(releases.length, 1);
  assert.match(String(releases[0]), /failed: ROLLBACK/);
});
