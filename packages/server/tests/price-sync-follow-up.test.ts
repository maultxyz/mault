import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { PRICES_SYNCED_API_PATH, pricesSyncedRequestSchema } from "@magic-vault/shared";
import {
  loadPricesSyncedStatus,
  reportPricesSynced,
  waitForPriceSyncFollowUps,
} from "../src/lib/prices-synced-report";

const SYNCED_AT = new Date("2026-12-23T07:40:00.123Z");

async function withServer(
  answers: (number | object)[],
  run: (apiUrl: string, requests: { path?: string; key?: unknown; body: string }[]) => Promise<void>,
) {
  const requests: { path?: string; key?: unknown; body: string }[] = [];
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      requests.push({ path: request.url, key: request.headers["x-api-key"], body });
      const answer = answers[requests.length - 1] ?? 500;
      response
        .writeHead(typeof answer === "number" ? answer : 200)
        .end(typeof answer === "number" ? "{}" : JSON.stringify({ success: true, data: answer }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/`, requests);
  } finally {
    server.close();
  }
}

test("new prices are reported with the sync key, and a busy server is asked again with the same time", async () => {
  await withServer([503, 202], async (apiUrl, requests) => {
    await reportPricesSynced({ apiUrl, apiKey: "mvsync_test", syncedAt: SYNCED_AT, retryDelaysMs: [1, 1] });
    assert.equal(requests.length, 2);
    assert.deepEqual(requests[1], {
      path: `/api${PRICES_SYNCED_API_PATH}`,
      key: "mvsync_test",
      body: JSON.stringify({ syncedAt: SYNCED_AT.toISOString() }),
    });
    assert.equal(requests[0].body, requests[1].body);
  });
});

test("a refused key fails at once and an unreachable server fails after its retries", async () => {
  await withServer([403, 202], async (apiUrl, requests) => {
    await assert.rejects(
      reportPricesSynced({ apiUrl, apiKey: "mvsync_test", syncedAt: SYNCED_AT, retryDelaysMs: [1] }),
      /HTTP 403/,
    );
    assert.equal(requests.length, 1);
  });
  await withServer([500, 500], async (apiUrl, requests) => {
    await assert.rejects(
      reportPricesSynced({ apiUrl, apiKey: "mvsync_test", syncedAt: SYNCED_AT, retryDelaysMs: [1] }),
      /HTTP 500/,
    );
    assert.equal(requests.length, 2);
  });
  await assert.rejects(
    reportPricesSynced({ apiUrl: undefined, apiKey: "mvsync_test", syncedAt: SYNCED_AT }),
    /must both be set/,
  );
});

const loadFrom = (apiUrl: string) => () => loadPricesSyncedStatus({ apiUrl, apiKey: "mvsync_test" });

test("checking the connection says why the server refused it", async () => {
  await withServer([403], async (apiUrl) => {
    await assert.rejects(loadFrom(apiUrl), /HTTP 403/);
  });
});

test("the workflow waits for the result, also through a server restart", async () => {
  const waiting = { waitingOrgCount: 2, completedOrgCount: 0, failedOrgCount: 0, repricedCardCount: 0 };
  const finished = { waitingOrgCount: 0, completedOrgCount: 1, failedOrgCount: 1, repricedCardCount: 7 };
  await withServer([waiting, 502, finished], async (apiUrl) => {
    assert.deepEqual(await waitForPriceSyncFollowUps({ loadStatus: loadFrom(apiUrl), pollMs: 1 }), {
      isFinished: true,
      status: finished,
    });
  });
  await withServer([waiting, waiting], async (apiUrl) => {
    assert.deepEqual(
      await waitForPriceSyncFollowUps({ loadStatus: loadFrom(apiUrl), pollMs: 60, maxWaitMs: 100 }),
      { isFinished: false, status: waiting },
    );
  });
});

test("a report can't be dated in the future, which would block later ones", () => {
  const isAccepted = (syncedAt: unknown) => pricesSyncedRequestSchema.safeParse({ syncedAt }).success;
  assert.equal(isAccepted(SYNCED_AT.toISOString().replace("2026", "2025")), true);
  assert.equal(isAccepted(new Date(Date.now() + 3_600_000).toISOString()), false);
  assert.equal(isAccepted("yesterday"), false);
  assert.equal(isAccepted(undefined), false);
});
