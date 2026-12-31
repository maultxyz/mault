import { lt, max, sql } from "drizzle-orm";
import { db } from "../db";
import { manapoolPrices } from "../db/schema";
import { CARD_API_HEADERS } from "./constants/card-search";
import { MANAPOOL_PRICES_SINGLES_URL } from "./constants/manapool";
import { MANAPOOL_PRICE_UPSERT_BATCH_SIZE } from "./constants/sync";
import {
  MANAPOOL_PRICES_DOWNLOAD_TIMEOUT_MS,
  MANAPOOL_PRICES_MIN_PULL_INTERVAL_MS,
} from "./constants/timing";
import type {
  ManapoolPriceSyncResult,
  ManapoolSinglesPriceEntry,
  ManapoolSinglesPriceFile,
} from "./interfaces/manapool-prices";

function dollarsOf(cents: number | null): number | null {
  return cents != null && Number.isFinite(cents) && cents > 0 ? cents / 100 : null;
}

async function upsertPrices(
  entries: ManapoolSinglesPriceEntry[],
  pulledAt: Date,
): Promise<void> {
  for (let i = 0; i < entries.length; i += MANAPOOL_PRICE_UPSERT_BATCH_SIZE) {
    const batch = entries.slice(i, i + MANAPOOL_PRICE_UPSERT_BATCH_SIZE);
    await db
      .insert(manapoolPrices)
      .values(
        batch.map((entry) => ({
          manapoolCardId: entry.card_id,
          scryfallId: entry.scryfall_id,
          tcgplayerProductId: entry.tcgplayer_product_id,
          market: dollarsOf(entry.price_market),
          marketFoil: dollarsOf(entry.price_market_foil),
          url: entry.url,
          updatedAt: pulledAt,
        })),
      )
      .onConflictDoUpdate({
        target: manapoolPrices.manapoolCardId,
        set: {
          scryfallId: sql`excluded.scryfall_id`,
          tcgplayerProductId: sql`excluded.tcgplayer_product_id`,
          market: sql`excluded.market`,
          marketFoil: sql`excluded.market_foil`,
          url: sql`excluded.url`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
  }
}

async function lastPulledAt(): Promise<Date | null> {
  const [row] = await db
    .select({ lastSynced: max(manapoolPrices.updatedAt) })
    .from(manapoolPrices);
  return row?.lastSynced ?? null;
}

export async function syncManapoolPrices({
  force = false,
  log,
}: {
  force?: boolean;
  log: (msg: string) => void;
}): Promise<ManapoolPriceSyncResult> {
  const pulledAt = await lastPulledAt();
  if (
    !force &&
    pulledAt &&
    Date.now() - pulledAt.getTime() < MANAPOOL_PRICES_MIN_PULL_INTERVAL_MS
  ) {
    log("Mana Pool: prices pulled recently; skipping.");
    return { prices: 0, removed: 0, skipped: true };
  }

  const startedAt = new Date();
  log("Mana Pool: downloading singles prices...");
  const res = await fetch(MANAPOOL_PRICES_SINGLES_URL, {
    headers: CARD_API_HEADERS,
    signal: AbortSignal.timeout(MANAPOOL_PRICES_DOWNLOAD_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`GET ${MANAPOOL_PRICES_SINGLES_URL} failed: HTTP ${res.status}`);
  }
  const file = (await res.json()) as ManapoolSinglesPriceFile;
  const entries = file.data.filter(
    (entry) => !!entry.card_id && (!!entry.scryfall_id || entry.tcgplayer_product_id != null),
  );
  log(`Mana Pool: saving ${entries.length} prices...`);
  await upsertPrices(entries, startedAt);

  const removed = await db
    .delete(manapoolPrices)
    .where(lt(manapoolPrices.updatedAt, startedAt))
    .returning({ manapoolCardId: manapoolPrices.manapoolCardId });

  log(
    `Mana Pool: ${entries.length} prices synced, ${removed.length} delisted (prices as of ${file.meta.as_of}).`,
  );
  return { prices: entries.length, removed: removed.length, skipped: false };
}
