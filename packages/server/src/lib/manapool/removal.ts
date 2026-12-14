import {
  MANAPOOL_MARKETPLACE_KEY,
  marketplaceByListedTag,
  type CardTag,
  type ManapoolErrorCode,
  type ManapoolRemovalResult,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { authQuery } from "../../db";
import { ACCOUNT_CHANGES_BLOCKED_WHILE_IMPERSONATING_MESSAGE } from "../constants/auth";
import {
  MANAPOOL_MANAGER_ROLES,
  MANAPOOL_MANAGERS_ONLY_MESSAGE,
  MANAPOOL_UNTAG_FAILED_MESSAGE,
} from "../constants/manapool";
import type { AppEnv } from "../../middleware/auth";
import { auditedQuery } from "../audit/audited-query";
import { unmarkCardsListedOnMarketplace } from "../marketplace-listings";
import { emitCollectionCardsChanged } from "../session-stream";
import { isManapoolAvailableFor } from "./availability";
import { hasManapoolConnection, loadManapoolConnectionStatus, recordManapoolError } from "./connection";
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

export async function removeFromManapoolBeforeUntagging(
  c: Context<AppEnv>,
  input: { scanIds: string[]; tags: readonly CardTag[]; enabled: boolean; isStaff: boolean },
): Promise<string | null> {
  const orgId = c.get("orgId");
  const untagsManapoolListing =
    !input.enabled && input.tags.some((tag) => marketplaceByListedTag(tag)?.key === MANAPOOL_MARKETPLACE_KEY);
  if (!untagsManapoolListing) return null;
  if (!(await isManapoolAvailableFor(orgId, input.isStaff)) || !(await hasManapoolConnection(orgId))) return null;
  if (!MANAPOOL_MANAGER_ROLES.includes(c.get("orgRole"))) return MANAPOOL_MANAGERS_ONLY_MESSAGE;
  if (c.get("impersonatedBy") !== null) return ACCOUNT_CHANGES_BLOCKED_WHILE_IMPERSONATING_MESSAGE;
  const removal = await removeCopiesFromManapool(c, input.scanIds);
  return removal.errorCode ? MANAPOOL_UNTAG_FAILED_MESSAGE : null;
}
