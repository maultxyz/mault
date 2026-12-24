import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { drizzle } from "drizzle-orm/pglite";
import type { PriceSyncFollowUpRunner } from "../src/lib/interfaces/price-sync-follow-up";
import { countPriceSyncQueue, listPriceSyncQueue } from "../src/lib/price-sync-queue-overview";

const MIGRATIONS = [
  "0306_price_sync_follow_ups",
  "0307_price_sync_follow_up_progress",
  "0308_price_sync_follow_up_queued_at",
];

test("the price sync queue shows each organization's status, problems first", async () => {
  const client = new PGlite();
  const runner = drizzle(client) as unknown as PriceSyncFollowUpRunner;
  for (const name of MIGRATIONS) {
    await client.exec(await readFile(new URL(`../../../drizzle/${name}.sql`, import.meta.url), "utf8"));
  }
  const now = Date.now();
  const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();
  const add = (orgId: string, startedAt: string | null, completedAt: string | null, failedAt: string | null) =>
    client.query(
      `INSERT INTO price_sync_follow_ups (org_id, prices_synced_at, started_at, completed_at, failed_at, repriced_card_count)
       VALUES ($1, $2, $3, $4, $5, 12)`,
      [orgId, at(60), startedAt, completedAt, failedAt],
    );
  await add("done", null, at(10), null);
  await add("untouched", null, null, null);
  await add("abandoned", at(20), null, null);
  await add("working", at(1), null, null);
  await add("broken", at(1), null, at(1));

  assert.deepEqual(await countPriceSyncQueue(runner), { failed: 1, running: 1, waiting: 2, finished: 1 });
  const entries = await listPriceSyncQueue(runner, 10);
  assert.deepEqual(
    entries.map(({ orgId, status }) => [orgId, status]),
    [
      ["broken", "failed"],
      ["working", "running"],
      ["abandoned", "waiting"],
      ["untouched", "waiting"],
      ["done", "finished"],
    ],
  );
  assert.equal(entries[0].endedAt, at(1));
  assert.equal(entries[1].endedAt, null);
  assert.equal(entries[0].repricedCardCount, 12);
  assert.equal((await listPriceSyncQueue(runner, 2)).length, 2);
});
