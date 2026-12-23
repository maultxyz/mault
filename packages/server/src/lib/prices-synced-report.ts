import { PRICES_SYNCED_API_PATH, PUBLIC_API_KEY_HEADER } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { cardPrices } from "../db/schema";
import {
  PRICES_SYNCED_REQUEST_RETRY_DELAYS_MS,
  PRICES_SYNCED_REQUEST_TIMEOUT_MS,
} from "./constants/price-sync-follow-up";
import type { PricesSyncedReport } from "./interfaces/price-sync-follow-up";

export async function latestCardPriceUpdate(): Promise<Date | null> {
  const [row] = await db
    .select({ updatedAt: sql<Date | null>`max(${cardPrices.updatedAt})`.mapWith(cardPrices.updatedAt) })
    .from(cardPrices);
  return row?.updatedAt ?? null;
}

export async function reportPricesSynced({
  apiUrl,
  apiKey,
  syncedAt,
  retryDelaysMs = PRICES_SYNCED_REQUEST_RETRY_DELAYS_MS,
}: PricesSyncedReport): Promise<void> {
  if (!apiUrl || !apiKey) throw new Error("MAULT_API_URL and MAULT_SYNC_API_KEY must both be set.");
  const url = `${apiUrl.replace(/\/+$/, "")}${PRICES_SYNCED_API_PATH}`;
  for (let attempt = 0; ; attempt += 1) {
    const failure = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", [PUBLIC_API_KEY_HEADER]: apiKey },
      body: JSON.stringify({ syncedAt: syncedAt.toISOString() }),
      signal: AbortSignal.timeout(PRICES_SYNCED_REQUEST_TIMEOUT_MS),
    }).then(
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
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
}
