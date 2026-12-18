import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { sql } from "drizzle-orm";
import pg from "pg";
import { authQuery, authReadQuery, pool } from "../src/db";
import { afterTransactionCommit } from "../src/db/after-commit";

const previousAuthProvider = process.env.AUTH_PROVIDER;

before(() => {
  process.env.AUTH_PROVIDER = "local";
});

after(() => {
  if (previousAuthProvider === undefined) delete process.env.AUTH_PROVIDER;
  else process.env.AUTH_PROVIDER = previousAuthProvider;
});

interface SubmittedQuery {
  submit(connection: unknown): Error | null;
  handleError(error: Error, connection: unknown): void;
  handleReadyForQuery(connection: unknown): void;
}

function createFakeClient({
  failingQueryText = null,
  failingCode = null,
}: { failingQueryText?: string | null; failingCode?: string | null } = {}) {
  const queries: string[] = [];
  const parsedTexts: string[][] = [];
  const releases: (Error | undefined)[] = [];
  const fail = (text: string) => {
    if (!failingQueryText || !text.includes(failingQueryText)) return null;
    return Object.assign(new Error(`failed: ${text}`), failingCode ? { code: failingCode } : {});
  };
  const client = {
    escapeLiteral: pg.Client.prototype.escapeLiteral,
    async query(config: string | { text: string } | SubmittedQuery) {
      if (typeof config === "object" && "submit" in config) {
        const parsed: string[] = [];
        let simpleText: string | null = null;
        const connection = {
          stream: {},
          parsedStatements: {},
          query: (text: string) => {
            simpleText = text;
          },
          parse: ({ text }: { text: string }) => parsed.push(text),
          bind: () => undefined,
          describe: () => undefined,
          execute: () => undefined,
          sync: () => undefined,
          flush: () => undefined,
        };
        config.submit(connection);
        const text = simpleText ?? parsed.join(" | ");
        queries.push(text);
        if (simpleText === null) parsedTexts.push(parsed);
        const error = fail(text);
        if (error) config.handleError(error, connection);
        else config.handleReadyForQuery(connection);
        return config;
      }
      const text = typeof config === "string" ? config : config.text;
      queries.push(text);
      const error = fail(text);
      if (error) throw error;
      return { rows: [], rowCount: 0, fields: [], command: "SELECT" };
    },
    release(error?: Error) {
      releases.push(error);
    },
  };
  return { client, queries, parsedTexts, releases };
}

const SETUP_PATTERN =
  /^SELECT set_config\('request\.jwt\.claims', '\{"sub":"user''1","org_id":"org"\}', true\), set_config\('role', 'authenticated', true\)/;

test("authQuery sends BEGIN and the claims with the first statement, then commits", async (t) => {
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
  const [begin, setup, firstStatement] = queries[0]!.split("; ");
  assert.equal(begin, "BEGIN");
  assert.match(setup!, SETUP_PATTERN);
  assert.match(setup!, /set_config\('statement_timeout', '\d+', true\)/);
  assert.match(setup!, /set_config\('lock_timeout', '500', true\)/);
  assert.equal(firstStatement, "SELECT 1");
  assert.deepEqual(queries.slice(1), ["savepoint sp1", "SELECT 2", "release savepoint sp1", "COMMIT"]);
  assert.deepEqual(releases, [undefined]);
});

test("a first statement with parameters is parsed after BEGIN and the claims in one batch", async (t) => {
  const { client, parsedTexts, queries } = createFakeClient();
  t.mock.method(pool, "connect", async () => client);
  await authQuery(JSON.stringify({ sub: "user'1", org_id: "org" }), async (tx) => {
    await tx.execute(sql`SELECT ${1}`);
  });
  assert.equal(parsedTexts.length, 1);
  assert.equal(parsedTexts[0]![0], "BEGIN");
  assert.match(parsedTexts[0]![1]!, SETUP_PATTERN);
  assert.equal(parsedTexts[0]![2], "SELECT $1");
  assert.equal(queries.at(-1), "COMMIT");
});

test("a transaction that sends no statement never opens or commits", async (t) => {
  const { client, queries, releases } = createFakeClient();
  t.mock.method(pool, "connect", async () => client);
  const events: string[] = [];
  const result = await authQuery("{}", async (tx) => {
    afterTransactionCommit(tx, () => events.push("committed"));
    return "cached";
  });
  assert.equal(result, "cached");
  assert.deepEqual(queries, []);
  assert.deepEqual(releases, [undefined]);
  assert.deepEqual(events, ["committed"]);
});

test("authQuery rolls back and rethrows the callback error", async (t) => {
  const { client, queries, releases } = createFakeClient();
  t.mock.method(pool, "connect", async () => client);
  const events: string[] = [];
  await assert.rejects(
    authQuery("{}", async (tx) => {
      await tx.execute(sql`SELECT 1`);
      afterTransactionCommit(tx, () => events.push("committed"));
      throw new Error("callback failed");
    }),
    /callback failed/,
  );
  assert.equal(queries.at(-1), "ROLLBACK");
  assert.deepEqual(releases, [undefined]);
  assert.deepEqual(events, []);
});

test("a callback that fails before any statement needs no rollback", async (t) => {
  const { client, queries, releases } = createFakeClient();
  t.mock.method(pool, "connect", async () => client);
  await assert.rejects(
    authQuery("{}", async () => {
      throw new Error("callback failed");
    }),
    /callback failed/,
  );
  assert.deepEqual(queries, []);
  assert.deepEqual(releases, [undefined]);
});

test("authQuery discards the connection when the rollback fails", async (t) => {
  const { client, releases } = createFakeClient({ failingQueryText: "ROLLBACK" });
  t.mock.method(pool, "connect", async () => client);
  await assert.rejects(
    authQuery("{}", async (tx) => {
      await tx.execute(sql`SELECT 1`);
      throw new Error("callback failed");
    }),
    /callback failed/,
  );
  assert.equal(releases.length, 1);
  assert.match(String(releases[0]), /failed: ROLLBACK/);
});

test("authReadQuery reads in a read-only transaction and commits after answering", async (t) => {
  const { client, queries, releases } = createFakeClient();
  t.mock.method(pool, "connect", async () => client);
  const result = await authReadQuery("{}", async (tx) => {
    await tx.execute(sql`SELECT 1`);
    return "read";
  });
  assert.equal(result, "read");
  assert.match(queries[0]!, /^BEGIN READ ONLY; SELECT /);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(queries.at(-1), "COMMIT");
  assert.deepEqual(releases, [undefined]);
});

test("authReadQuery reruns a callback that writes as an ordinary transaction", async (t) => {
  const { client, queries } = createFakeClient({ failingQueryText: "INSERT", failingCode: "25006" });
  t.mock.method(pool, "connect", async () => client);
  t.mock.method(console, "warn", () => undefined);
  let attempts = 0;
  await assert.rejects(
    authReadQuery("{}", async (tx) => {
      attempts++;
      await tx.execute(sql`INSERT INTO t VALUES (1)`);
    }),
  );
  assert.equal(attempts, 2);
  assert.match(queries[0]!, /^BEGIN READ ONLY; /);
  assert.ok(queries.some((query) => /^BEGIN; /.test(query)));
});
