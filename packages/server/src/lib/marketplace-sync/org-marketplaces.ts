import { marketplaceByKey, type MarketplaceActivityKind, type MarketplaceKey } from "@magic-vault/shared";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { singleStatementDb, type db, type Transaction } from "../../db";
import { marketplaceStockRemovals, orgMarketplaces } from "../../db/schema";
import {
  MARKETPLACE_STOCK_SYNC_SETTINGS_CACHE_MAX_ENTRIES,
  MARKETPLACE_STOCK_SYNC_SETTINGS_CACHE_TTL_MS,
} from "../constants/marketplace-sync";
import { createTtlCache } from "../ttl-cache";

const stockSyncMarketplacesCache = createTtlCache<MarketplaceKey[]>({
  name: "marketplaces.stockSync",
  ttlMs: MARKETPLACE_STOCK_SYNC_SETTINGS_CACHE_TTL_MS,
  maxEntries: MARKETPLACE_STOCK_SYNC_SETTINGS_CACHE_MAX_ENTRIES,
  hasSecretKeys: false,
});

function knownMarketplaceKeys(values: string[]): MarketplaceKey[] {
  return values.flatMap((value) => marketplaceByKey(value)?.key ?? []);
}

export async function loadStockSyncMarketplaces(orgId: string): Promise<MarketplaceKey[]> {
  const cached = stockSyncMarketplacesCache.get(orgId);
  if (cached) return cached;
  const rows = await singleStatementDb
    .select({ marketplace: orgMarketplaces.marketplace })
    .from(orgMarketplaces)
    .where(and(eq(orgMarketplaces.orgId, orgId), isNotNull(orgMarketplaces.stockSyncEnabledAt)));
  const marketplaces = knownMarketplaceKeys(rows.map((row) => row.marketplace));
  stockSyncMarketplacesCache.set(orgId, marketplaces);
  return marketplaces;
}

export async function setMarketplaceStockSync(
  tx: Transaction,
  orgId: string,
  marketplace: MarketplaceKey,
  syncsStock: boolean,
): Promise<void> {
  await tx
    .insert(orgMarketplaces)
    .values({ orgId, marketplace, stockSyncEnabledAt: syncsStock ? new Date() : null })
    .onConflictDoUpdate({
      target: [orgMarketplaces.orgId, orgMarketplaces.marketplace],
      set: {
        stockSyncEnabledAt: syncsStock
          ? sql`COALESCE(${orgMarketplaces.stockSyncEnabledAt}, now())`
          : null,
        updatedAt: new Date(),
      },
    });
  if (!syncsStock) {
    await tx
      .delete(marketplaceStockRemovals)
      .where(and(eq(marketplaceStockRemovals.orgId, orgId), eq(marketplaceStockRemovals.marketplace, marketplace)));
  }
  stockSyncMarketplacesCache.deleteWhere((key) => key === orgId);
}

export async function recordMarketplaceActivity(
  runner: Transaction | typeof db,
  orgId: string,
  marketplace: MarketplaceKey,
  kind: MarketplaceActivityKind,
  errorCode: string | null,
): Promise<void> {
  const now = new Date().toISOString();
  const patch = errorCode ? { lastFailedAt: now, lastErrorCode: errorCode } : { lastSucceededAt: now };
  await runner
    .insert(orgMarketplaces)
    .values({ orgId, marketplace, activities: { [kind]: { lastSucceededAt: null, lastFailedAt: null, lastErrorCode: null, ...patch } } })
    .onConflictDoUpdate({
      target: [orgMarketplaces.orgId, orgMarketplaces.marketplace],
      set: {
        activities: sql`${orgMarketplaces.activities} || jsonb_build_object(${kind}::text, COALESCE(${orgMarketplaces.activities} -> ${kind}::text, '{}'::jsonb) || ${JSON.stringify(patch)}::jsonb)`,
        updatedAt: new Date(),
      },
    });
}
