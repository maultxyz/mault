import {
  MANAPOOL_MARKETPLACE_KEY,
  type ManapoolErrorCode,
  type ManapoolRemovalResult,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { authQuery } from "../../db";
import type { AppEnv } from "../../middleware/auth";
import { auditedQuery } from "../audit/audited-query";
import { unmarkCardsListedOnMarketplace } from "../marketplace-listings";
import { emitCollectionCardsChanged } from "../session-stream";
import { loadManapoolConnectionStatus, recordManapoolError } from "./connection";
import { manapoolErrorCodeOf, sendManapoolInventoryChanges, withManapoolInventoryLock } from "./inventory-send";
import { fetchManapoolListedQuantities } from "./listing-check";
import { planManapoolRemovals } from "./listings";
import { loadManapoolListedCards } from "./ready-copies";

export async function removeCopiesFromManapool(
  c: Context<AppEnv>,
  scanIds: string[],
): Promise<ManapoolRemovalResult> {
  const orgId = c.get("orgId");
  const selectedCopyCount = new Set(scanIds).size;
  const result = async (
    removedCopyCount: number,
    errorCode: ManapoolErrorCode | null,
    changedCollectionGuids: string[] = [],
  ): Promise<ManapoolRemovalResult> => ({
    status: await loadManapoolConnectionStatus(orgId, true),
    removedCopyCount,
    notListedCopyCount: errorCode ? 0 : selectedCopyCount - removedCopyCount,
    changedCollectionGuids,
    errorCode,
  });
  return withManapoolInventoryLock(orgId, () => result(0, "uploadInProgress"), async () => {
    let listedQuantities: Map<string, number>;
    try {
      listedQuantities = await fetchManapoolListedQuantities(orgId);
    } catch (error) {
      const errorCode = manapoolErrorCodeOf(error);
      await recordManapoolError(orgId, errorCode);
      return result(0, errorCode);
    }
    const listedCards = await authQuery(c.get("jwtClaims"), (tx) => loadManapoolListedCards(tx, orgId, scanIds));
    const plan = planManapoolRemovals(listedCards, listedQuantities);
    const sent = await sendManapoolInventoryChanges(orgId, plan.changes);
    const removedCardIds = [...plan.alreadyGoneCardIds, ...sent.sentCardIds];
    const delisted =
      removedCardIds.length === 0
        ? { collectionGuids: [] }
        : await auditedQuery(c, (tx, audit) =>
            unmarkCardsListedOnMarketplace(tx, audit, orgId, removedCardIds, MANAPOOL_MARKETPLACE_KEY),
          );
    for (const collectionGuid of delisted.collectionGuids) emitCollectionCardsChanged(orgId, collectionGuid);
    if (sent.errorCode) await recordManapoolError(orgId, sent.errorCode);
    return result(removedCardIds.length, sent.errorCode, delisted.collectionGuids);
  });
}
