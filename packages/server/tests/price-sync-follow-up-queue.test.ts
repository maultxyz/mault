import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { beforeEach, test } from "node:test";
import { drizzle } from "drizzle-orm/pglite";
import type { PriceSyncFollowUp, PriceSyncFollowUpDatabase } from "../src/lib/interfaces/price-sync-follow-up";
import { createPriceSyncFollowUpLoop } from "../src/lib/price-sync-follow-up-loop";
import {
  claimNextPriceSyncFollowUp,
  loadPriceSyncFollowUpStatus,
  msUntilPricesSyncedIsAccepted,
  markFollowUpRepriced,
  queuePriceSyncFollowUps,
  saveRepricedPage,
} from "../src/lib/price-sync-follow-up-queue";

const SERVER = "https://shop.example";
const RETRY_AFTER_MS = 5 * 60_000;
const MIGRATIONS = ["0306_price_sync_follow_ups", "0307_price_sync_follow_up_progress", "0308_price_sync_follow_up_queued_at"];
const client = new PGlite();
const database = drizzle(client) as unknown as PriceSyncFollowUpDatabase;
const night = (day: number) => new Date(Date.UTC(2026, 11, day, 7, 40, 0, 123));
const queue = (day: number, serverUrl = SERVER) => queuePriceSyncFollowUps(database, serverUrl, night(day));
const claim = (serverUrl = SERVER) => claimNextPriceSyncFollowUp(database, serverUrl, RETRY_AFTER_MS);
const status = () => loadPriceSyncFollowUpStatus(database, SERVER);
const passRetryTime = () =>
  client.query("UPDATE price_sync_follow_ups SET started_at = started_at - interval '6 minutes'");

async function runLoop(
  runOrg: (followUp: PriceSyncFollowUp) => Promise<void>,
  whenReady: Promise<void> = Promise.resolve(),
) {
  const reported: Record<string, unknown>[] = [];
  const loop = createPriceSyncFollowUpLoop({
    database,
    serverUrl: SERVER,
    retryAfterMs: RETRY_AFTER_MS,
    whenReady,
    runOrg,
    reportError: (_error, properties) => reported.push(properties),
  });
  loop.start();
  await loop.whenIdle();
  return reported;
}

beforeEach(async (context) => {
  context.mock.method(console, "error", () => {});
  context.mock.method(console, "info", () => {});
  await client.exec("DROP TABLE IF EXISTS price_sync_follow_ups, org_settings, collection_value_snapshots");
  await client.exec("CREATE TABLE org_settings (org_id text PRIMARY KEY, sell_config jsonb)");
  await client.exec("CREATE TABLE collection_value_snapshots (org_id text, day date)");
  for (const name of MIGRATIONS) {
    await client.exec(await readFile(new URL(`../../../drizzle/${name}.sql`, import.meta.url), "utf8"));
  }
  await client.exec(`INSERT INTO org_settings VALUES
    ('a', '{"autoRepriceAfterPriceSync": true}'),
    ('b', '{"priceWarnings": {"isEnabled": true}}'),
    ('unused', '{"autoRepriceAfterPriceSync": false}')`);
});

test("only organizations that use nightly prices are queued, once per price sync", async () => {
  assert.equal(await queue(20), 2);
  const ran: string[] = [];
  await runLoop(async ({ orgId }) => void ran.push(orgId));
  assert.deepEqual(ran, ["a", "b"]);
  assert.equal(await queue(20), 0);
  assert.equal(await queue(19), 0);
  assert.equal(await claim(), null);
  assert.equal(await queue(21), 2);
});

test("a server only takes work it accepted itself", async () => {
  await queue(20);
  assert.equal(await claim("http://localhost:5173"), null);
  assert.equal((await claim())?.orgId, "a");
});

test("a claimed organization is left alone until its server has been silent for the retry time", async () => {
  await queue(20);
  await claim();
  assert.equal((await claim())?.orgId, "b");
  assert.equal(await claim(), null);
  await passRetryTime();
  assert.equal((await claim())?.attempts, 2);
});

test("nothing runs before flags and plans have loaded", async () => {
  await queue(20);
  let isLoaded = false;
  const whenReady = new Promise<void>((resolve) =>
    setTimeout(() => {
      isLoaded = true;
      resolve();
    }, 30),
  );
  await runLoop(async () => assert.equal(isLoaded, true), whenReady);
  assert.equal((await status()).completedOrgCount, 2);
});

test("a failed organization waits between attempts, is reported once and can be queued again", async () => {
  await queue(20);
  const attempts: number[] = [];
  const runOrg = async (followUp: PriceSyncFollowUp) => {
    if (followUp.orgId !== "a") return;
    attempts.push(followUp.attempts);
    throw new Error("database is down");
  };
  const reported = await runLoop(runOrg);
  assert.deepEqual(attempts, [1]);
  assert.deepEqual(await status(), {
    waitingOrgCount: 1,
    completedOrgCount: 1,
    failedOrgCount: 0,
    repricedCardCount: 0,
  });
  for (let run = 0; run < 5; run += 1) {
    await passRetryTime();
    reported.push(...(await runLoop(runOrg)));
  }
  assert.deepEqual(attempts, [1, 2, 3, 4, 5]);
  assert.deepEqual(reported, [{ task: "price-follow-up", orgId: "a", attempts: 5 }]);
  assert.equal((await status()).failedOrgCount, 1);
  assert.equal(await queue(20), 1);
  assert.equal((await claim())?.attempts, 1);
});

test("an organization whose runs keep crashing the server is given up on", async () => {
  await queue(20);
  await client.query("UPDATE price_sync_follow_ups SET attempts = 5 WHERE org_id = 'a'");
  const ran: string[] = [];
  const reported = await runLoop(async ({ orgId }) => void ran.push(orgId));
  assert.deepEqual(ran, ["b"]);
  assert.equal(reported.length, 1);
  assert.equal((await status()).failedOrgCount, 1);
});

test("the queue being unreachable is reported instead of ending the night silently", async () => {
  await queue(20);
  await client.exec("ALTER TABLE price_sync_follow_ups RENAME TO unreachable");
  const reported = await runLoop(async () => {});
  assert.deepEqual(reported, [{ task: "price-follow-up" }]);
  await client.exec("DROP TABLE unreachable");
});

test("a retry knows what earlier attempts already repriced, a new price sync starts at zero", async () => {
  await client.query("DELETE FROM org_settings WHERE org_id = 'b'");
  await queue(20);
  const first = await claim();
  assert.ok(first);
  await saveRepricedPage(database, first, { changedCount: 4000, valueChange: 12.5 });
  await saveRepricedPage(database, first, { changedCount: 3, valueChange: -2 });
  await markFollowUpRepriced(database, first);
  await passRetryTime();
  const retried = await claim();
  assert.equal(retried?.repricedCardCount, 4003);
  assert.equal(retried?.repricedValueChange, 10.5);
  assert.ok(retried?.repricedAt);
  await queue(21);
  await passRetryTime();
  const fresh = await claim();
  assert.equal(fresh?.repricedCardCount, 0);
  assert.equal(fresh?.repricedAt, null);
});

test("prices that arrive while an organization runs make it run again", async () => {
  await queue(20);
  const syncedDays: number[] = [];
  await runLoop(async (followUp) => {
    if (followUp.orgId !== "a") return;
    syncedDays.push(followUp.pricesSyncedAt.getUTCDate());
    if (syncedDays.length > 1) return;
    await queue(21);
    await saveRepricedPage(database, followUp, { changedCount: 9, valueChange: 1 });
  });
  assert.deepEqual(syncedDays, [20, 21]);
  assert.deepEqual(await status(), {
    waitingOrgCount: 0,
    completedOrgCount: 2,
    failedOrgCount: 0,
    repricedCardCount: 0,
  });
});

test("organizations with recent collection values are followed up without nightly prices", async () => {
  await client.exec(`INSERT INTO collection_value_snapshots VALUES
    ('a', current_date), ('widget', current_date), ('widget', current_date - 1), ('left', current_date - 60)`);
  assert.equal(await queue(20), 3);
  const ran: string[] = [];
  await runLoop(async ({ orgId }) => void ran.push(orgId));
  assert.deepEqual(ran, ["a", "b", "widget"]);
});

test("newer prices are refused for a few minutes, a repeated report never is", async () => {
  const wait = (day: number, serverUrl = SERVER) => msUntilPricesSyncedIsAccepted(database, serverUrl, night(day));
  assert.equal(await wait(20), 0);
  await queue(20);
  assert.equal(await wait(20), 0);
  assert.equal(await wait(21, "https://other.example"), 0);
  const waitMs = await wait(21);
  assert.ok(waitMs > 9 * 60_000 && waitMs <= 10 * 60_000);
  await client.query("UPDATE price_sync_follow_ups SET queued_at = queued_at - interval '10 minutes'");
  assert.equal(await wait(21), 0);
});

test("an organization that stopped using nightly prices doesn't keep the status failed", async () => {
  await queue(20);
  await client.query("UPDATE price_sync_follow_ups SET failed_at = now() WHERE org_id = 'a'");
  await client.query("DELETE FROM org_settings WHERE org_id = 'a'");
  await queue(21);
  assert.equal((await status()).failedOrgCount, 0);
});
