import { max, sql } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { cardmarketPrices, cardmarketProducts } from "../db/schema";
import { downloadCardmarketProducts, requestCardmarketFile } from "./cardmarket-catalog";
import { cardmarketMatchName } from "./card-search/cardmarket-prices";
import { adapterEntriesForGameKeys } from "./card-search/resolve";
import {
  CARDMARKET_PRICE_UPSERT_BATCH_SIZE,
  CARDMARKET_PRODUCT_UPSERT_BATCH_SIZE,
} from "./constants/sync";
import { CARDMARKET_CATALOG_URL } from "./constants/urls";
import type {
  CardmarketPriceGuideEntry,
  CardmarketPriceGuideFile,
  CardmarketPriceGuideMeasure,
  CardmarketProduct,
  CardmarketSyncResult,
} from "./interfaces/cardmarket";

function priceGuideUrl(gameId: number): string {
  return `${CARDMARKET_CATALOG_URL}/priceGuide/price_guide_${gameId}.json`;
}

async function lastModified(url: string): Promise<Date | null> {
  const header = (await requestCardmarketFile(url, { method: "HEAD" })).headers.get("last-modified");
  return header ? new Date(header) : null;
}

function positive(value: number | null | undefined): number | null {
  return value != null && value > 0 ? value : null;
}

function foilColumnPrice(
  entry: CardmarketPriceGuideEntry,
  measure: CardmarketPriceGuideMeasure,
): number | null {
  return positive(entry[`${measure}-foil`] ?? entry[`${measure}-holo`]);
}

export function cardmarketPriceRow(gameId: number, entry: CardmarketPriceGuideEntry) {
  return {
    productId: entry.idProduct,
    gameId,
    low: positive(entry.low),
    trend: positive(entry.trend),
    avg: positive(entry.avg),
    avg1: positive(entry.avg1),
    avg7: positive(entry.avg7),
    avg30: positive(entry.avg30),
    lowFoil: foilColumnPrice(entry, "low"),
    trendFoil: foilColumnPrice(entry, "trend"),
    avgFoil: foilColumnPrice(entry, "avg"),
    avg1Foil: foilColumnPrice(entry, "avg1"),
    avg7Foil: foilColumnPrice(entry, "avg7"),
    avg30Foil: foilColumnPrice(entry, "avg30"),
  };
}

async function upsertPrices(
  tx: Transaction,
  gameId: number,
  entries: CardmarketPriceGuideEntry[],
): Promise<void> {
  for (let i = 0; i < entries.length; i += CARDMARKET_PRICE_UPSERT_BATCH_SIZE) {
    const batch = entries.slice(i, i + CARDMARKET_PRICE_UPSERT_BATCH_SIZE);
    await tx
      .insert(cardmarketPrices)
      .values(batch.map((entry) => cardmarketPriceRow(gameId, entry)))
      .onConflictDoUpdate({
        target: cardmarketPrices.productId,
        set: {
          gameId: sql`excluded.game_id`,
          low: sql`excluded.low`,
          trend: sql`excluded.trend`,
          avg: sql`excluded.avg`,
          avg1: sql`excluded.avg1`,
          avg7: sql`excluded.avg7`,
          avg30: sql`excluded.avg30`,
          lowFoil: sql`excluded.low_foil`,
          trendFoil: sql`excluded.trend_foil`,
          avgFoil: sql`excluded.avg_foil`,
          avg1Foil: sql`excluded.avg1_foil`,
          avg7Foil: sql`excluded.avg7_foil`,
          avg30Foil: sql`excluded.avg30_foil`,
          updatedAt: sql`now()`,
        },
      });
  }
}

async function upsertProducts(
  gameId: number,
  products: CardmarketProduct[],
): Promise<void> {
  for (
    let i = 0;
    i < products.length;
    i += CARDMARKET_PRODUCT_UPSERT_BATCH_SIZE
  ) {
    const batch = products.slice(i, i + CARDMARKET_PRODUCT_UPSERT_BATCH_SIZE);
    await db
      .insert(cardmarketProducts)
      .values(
        batch.map((p) => ({
          productId: p.idProduct,
          gameId,
          name: p.name,
          matchName: cardmarketMatchName(p.name),
          expansionId: p.idExpansion,
          metacardId: p.idMetacard,
        })),
      )
      .onConflictDoUpdate({
        target: cardmarketProducts.productId,
        set: {
          gameId: sql`excluded.game_id`,
          name: sql`excluded.name`,
          matchName: sql`excluded.match_name`,
          expansionId: sql`excluded.expansion_id`,
          metacardId: sql`excluded.metacard_id`,
          updatedAt: sql`now()`,
        },
      });
  }
}

async function lastSyncedByGame(): Promise<Map<number, Date>> {
  const rows = await db
    .select({
      gameId: cardmarketPrices.gameId,
      lastSynced: max(cardmarketPrices.updatedAt),
    })
    .from(cardmarketPrices)
    .groupBy(cardmarketPrices.gameId);
  return new Map(
    rows.flatMap((r) => (r.lastSynced ? [[r.gameId, r.lastSynced]] : [])),
  );
}

export async function syncCardmarketPrices({
  force = false,
  gameKeys,
  log,
}: {
  force?: boolean;
  gameKeys?: string[];
  log: (msg: string) => void;
}): Promise<CardmarketSyncResult> {
  const needsProducts = new Map<number, boolean>();
  for (const [, adapter] of adapterEntriesForGameKeys(gameKeys)) {
    if (!adapter.cardmarket) continue;
    const { gameId, productNames } = adapter.cardmarket;
    needsProducts.set(
      gameId,
      (needsProducts.get(gameId) ?? false) || !!productNames,
    );
  }

  const syncedAt = await lastSyncedByGame();
  const result: CardmarketSyncResult = {
    prices: 0,
    products: 0,
    skippedGames: 0,
    failedGames: 0,
    changedGameIds: [],
  };

  for (const [gameId, matchesProducts] of needsProducts) {
    try {
      const guideUrl = priceGuideUrl(gameId);
      log(`Game ${gameId}: checking price guide...`);
      const modifiedAt = await lastModified(guideUrl);
      const pulledAt = syncedAt.get(gameId);
      if (!force && modifiedAt && pulledAt && pulledAt >= modifiedAt) {
        result.skippedGames++;
        log(`Game ${gameId}: price guide already pulled; skipping.`);
        continue;
      }

      let products = 0;
      if (matchesProducts) {
        log(`Game ${gameId}: downloading product list...`);
        const list = await downloadCardmarketProducts(gameId);
        await upsertProducts(gameId, list);
        products = list.length;
      }

      log(`Game ${gameId}: downloading price guide...`);
      const guide = (await (
        await requestCardmarketFile(guideUrl)
      ).json()) as CardmarketPriceGuideFile;
      await db.transaction((tx) => upsertPrices(tx, gameId, guide.priceGuides));
      result.changedGameIds.push(gameId);

      result.prices += guide.priceGuides.length;
      result.products += products;
      log(
        `Game ${gameId}: ${guide.priceGuides.length} prices, ${products} products (guide ${guide.createdAt}).`,
      );
    } catch (err) {
      result.failedGames++;
      log(`Game ${gameId}: ${String(err)}`);
    }
  }

  log(
    `Done. ${result.prices} prices and ${result.products} products synced, ${result.skippedGames} games skipped, ${result.failedGames} failed.`,
  );
  return result;
}
