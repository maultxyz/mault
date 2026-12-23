import {
  PRICES_SYNCED_API_PATH,
  PUBLIC_API_KEY_HEADER,
  type PriceSyncFollowUpStatus,
} from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { setTimeout as wait } from "node:timers/promises";
import { db } from "../db";
import { cardPrices } from "../db/schema";
import {
  PRICES_SYNCED_REQUEST_RETRY_DELAYS_MS,
  PRICES_SYNCED_REQUEST_TIMEOUT_MS,
  PRICES_SYNCED_STATUS_MAX_WAIT_MS,
  PRICES_SYNCED_STATUS_POLL_MS,
} from "./constants/price-sync-follow-up";
import type {
  PricesSyncedOutcome,
  PricesSyncedReport,
  PricesSyncedServer,
  PricesSyncedStatusWait,
} from "./interfaces/price-sync-follow-up";

export async function latestCardPriceUpdate(): Promise<Date | null> {
  const [row] = await db
    .select({ updatedAt: sql<Date | null>`max(${cardPrices.updatedAt})`.mapWith(cardPrices.updatedAt) })
    .from(cardPrices);
  return row?.updatedAt ?? null;
}

function requestPricesSynced({ apiUrl, apiKey }: PricesSyncedServer, body?: object): Promise<Response> {
  if (!apiUrl || !apiKey) throw new Error("MAULT_API_URL and MAULT_SYNC_API_KEY must both be set.");
  return fetch(`${apiUrl.replace(/\/+$/, "")}${PRICES_SYNCED_API_PATH}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", [PUBLIC_API_KEY_HEADER]: apiKey },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(PRICES_SYNCED_REQUEST_TIMEOUT_MS),
  });
}

export async function reportPricesSynced({
  syncedAt,
  retryDelaysMs = PRICES_SYNCED_REQUEST_RETRY_DELAYS_MS,
  ...server
}: PricesSyncedReport): Promise<void> {
  for (let attempt = 0; ; attempt += 1) {
    const failure = await requestPricesSynced(server, { syncedAt: syncedAt.toISOString() }).then(
      async (response) => {
        await response.body?.cancel();
        return response.ok ? null : { status: response.status, reason: `HTTP ${response.status}` };
      },
      (error: unknown) => ({ status: null, reason: error instanceof Error ? error.name : "network error" }),
    );
    if (!failure) return;
    const isWorthRetrying = failure.status === null || failure.status >= 500 || failure.status === 429;
    const delayMs = retryDelaysMs[attempt];
    if (!isWorthRetrying || delayMs === undefined) {
      throw new Error(`The server didn't accept the new prices (${failure.reason}).`);
    }
    await wait(delayMs);
  }
}

async function loadPricesSyncedStatus(server: PricesSyncedServer): Promise<PriceSyncFollowUpStatus | null> {
  try {
    const response = await requestPricesSynced(server);
    if (!response.ok) {
      await response.body?.cancel();
      return null;
    }
    return ((await response.json()) as { data: PriceSyncFollowUpStatus }).data;
  } catch {
    return null;
  }
}

export async function waitForPriceSyncFollowUps({
  pollMs = PRICES_SYNCED_STATUS_POLL_MS,
  maxWaitMs = PRICES_SYNCED_STATUS_MAX_WAIT_MS,
  ...server
}: PricesSyncedStatusWait): Promise<PricesSyncedOutcome> {
  const deadline = Date.now() + maxWaitMs;
  let status: PriceSyncFollowUpStatus | null = null;
  for (;;) {
    status = (await loadPricesSyncedStatus(server)) ?? status;
    if (status?.waitingOrgCount === 0) return { isFinished: true, status };
    if (Date.now() + pollMs > deadline) return { isFinished: false, status };
    await wait(pollMs);
  }
}
