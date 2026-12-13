import { MANAPOOL_MARKETPLACE_KEY, type MarketplaceStockSyncResult } from "@magic-vault/shared";
import { db } from "../../db";
import {
  MARKETPLACE_STOCK_REMOVALS_PER_RUN,
  MARKETPLACE_STOCK_SYNC_BUSY_ERROR_CODE,
} from "../constants/marketplace-sync";
import { deleteStockRemovals, loadStockRemovalCopies } from "../marketplace-sync/stock-removals";
import { recordManapoolError } from "./connection";
import { manapoolErrorCodeOf, sendManapoolInventoryChanges, withManapoolInventoryLock } from "./inventory-send";
import { fetchManapoolListedQuantities } from "./listing-check";
import { planManapoolRemovals } from "./listings";

export function sendManapoolStockRemovals(orgId: string): Promise<MarketplaceStockSyncResult> {
  return withManapoolInventoryLock(
    orgId,
    async () => ({ removedCount: 0, errorCode: MARKETPLACE_STOCK_SYNC_BUSY_ERROR_CODE }),
    async () => {
      const pending = await db.transaction((tx) =>
        loadStockRemovalCopies(tx, orgId, MANAPOOL_MARKETPLACE_KEY, MARKETPLACE_STOCK_REMOVALS_PER_RUN),
      );
      if (pending.length === 0) return { removedCount: 0, errorCode: null };
      let listedQuantities: Map<string, number>;
      try {
        listedQuantities = await fetchManapoolListedQuantities(orgId);
      } catch (error) {
        const errorCode = manapoolErrorCodeOf(error);
        await recordManapoolError(orgId, errorCode);
        return { removedCount: 0, errorCode };
      }
      const copies = pending.map((removal) => removal.copy);
      const plan = planManapoolRemovals(copies, listedQuantities);
      const planned = new Set([...plan.alreadyGoneCardIds, ...plan.changes.flatMap((change) => change.cardIds)]);
      const neverListable = copies.filter((copy) => !planned.has(copy.scanId)).map((copy) => copy.scanId);
      const sent = await sendManapoolInventoryChanges(orgId, plan.changes);
      const done = [...neverListable, ...plan.alreadyGoneCardIds, ...sent.sentCardIds];
      if (done.length > 0) {
        await db.transaction((tx) => deleteStockRemovals(tx, orgId, MANAPOOL_MARKETPLACE_KEY, done));
      }
      if (sent.errorCode) await recordManapoolError(orgId, sent.errorCode);
      return { removedCount: done.length, errorCode: sent.errorCode };
    },
  );
}
