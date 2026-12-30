import { backgroundWorkDb, type Transaction } from "../../db";
import { automaticAuditRecorder } from "../audit/audit-log";
import {
  MARKETPLACE_STOCK_SYNC_BUSY_ERROR_CODE,
  MARKETPLACE_STOCK_SYNC_BUSY_RETRY_MS,
  MARKETPLACE_STOCK_SYNC_DELAY_MS,
} from "../constants/marketplace-sync";
import type { AuditRecorder } from "../interfaces/audit";
import type { MarketplaceStockSyncResults } from "../interfaces/marketplace-sync";
import { emitCollectionCardsChanged } from "../session-stream";
import { loadStockSyncMarketplaces, recordMarketplaceActivity } from "./org-marketplaces";
import { queueHeldListedCopies } from "./stock-removals";
import { MARKETPLACE_STOCK_REMOVERS } from "./stock-removers";

const scheduledOrgs = new Map<string, ReturnType<typeof setTimeout>>();
const runningOrgs = new Set<string>();
const orgsWithChangesWhileRunning = new Set<string>();

async function runScheduledStockSync(orgId: string): Promise<void> {
  scheduledOrgs.delete(orgId);
  runningOrgs.add(orgId);
  let retriesAfterBusy = false;
  try {
    const results = await syncMarketplaceStock(orgId);
    retriesAfterBusy = Object.values(results).some(
      (result) => result?.errorCode === MARKETPLACE_STOCK_SYNC_BUSY_ERROR_CODE,
    );
  } catch (error) {
    console.error("[marketplace-stock-sync] Stock sync failed for org", orgId, error);
  } finally {
    runningOrgs.delete(orgId);
    if (orgsWithChangesWhileRunning.delete(orgId)) scheduleMarketplaceStockSync(orgId);
    else if (retriesAfterBusy) scheduleMarketplaceStockSync(orgId, MARKETPLACE_STOCK_SYNC_BUSY_RETRY_MS);
  }
}

export function scheduleMarketplaceStockSync(orgId: string, delayMs = MARKETPLACE_STOCK_SYNC_DELAY_MS): void {
  if (runningOrgs.has(orgId)) {
    orgsWithChangesWhileRunning.add(orgId);
    return;
  }
  if (scheduledOrgs.has(orgId)) return;
  scheduledOrgs.set(orgId, setTimeout(() => void runScheduledStockSync(orgId), delayMs));
}

export async function setAsideHeldListedCopies(tx: Transaction, audit: AuditRecorder, orgId: string): Promise<string[]> {
  return queueHeldListedCopies(tx, audit, orgId, await loadStockSyncMarketplaces(orgId));
}

export async function syncMarketplaceStock(orgId: string): Promise<MarketplaceStockSyncResults> {
  const marketplaces = await loadStockSyncMarketplaces(orgId);
  if (marketplaces.length === 0) return {};
  const changedCollectionGuids = await backgroundWorkDb.transaction((tx) =>
    queueHeldListedCopies(tx, automaticAuditRecorder(tx, orgId), orgId, marketplaces),
  );
  for (const guid of changedCollectionGuids) emitCollectionCardsChanged(orgId, guid);
  const results: MarketplaceStockSyncResults = {};
  for (const marketplace of marketplaces) {
    const remover = MARKETPLACE_STOCK_REMOVERS[marketplace];
    if (!remover) continue;
    const result = await remover(orgId);
    results[marketplace] = result;
    if (result.errorCode === MARKETPLACE_STOCK_SYNC_BUSY_ERROR_CODE) continue;
    if (result.removedCount > 0 || result.errorCode) {
      await recordMarketplaceActivity(backgroundWorkDb, orgId, marketplace, "stockSync", result.errorCode);
    }
  }
  return results;
}
