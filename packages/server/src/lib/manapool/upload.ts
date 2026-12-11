import {
  MANAPOOL_MARKETPLACE_KEY,
  type ManapoolErrorCode,
  type ManapoolUploadResult,
  type ManapoolUploadSkipped,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { authQuery } from "../../db";
import type { AppEnv } from "../../middleware/auth";
import { auditedQuery } from "../audit/audited-query";
import { markCardsListedOnMarketplace } from "../marketplace-listings";
import { emitCollectionCardsChanged } from "../session-stream";
import { loadManapoolConnectionStatus, recordManapoolUpload } from "./connection";
import { manapoolErrorCodeOf, sendManapoolInventoryChanges, withManapoolInventoryLock } from "./inventory-send";
import { announceManapoolDelisted, delistCopiesMissingFromManapool, fetchManapoolListedQuantities } from "./listing-check";
import { manapoolInventoryUpdate } from "./listings";
import { loadManapoolReadyCopies } from "./ready-copies";
import { recordManapoolSentPrices } from "./listing-prices";
import type { ManapoolListingDraft } from "../interfaces/manapool";

async function markUploaded(
  c: Context<AppEnv>,
  orgId: string,
  listings: ManapoolListingDraft[],
  cardIds: string[],
): Promise<string[]> {
  if (cardIds.length === 0) return [];
  const marked = await auditedQuery(c, async (tx, audit) => {
    await recordManapoolSentPrices(tx, orgId, listings, new Set(cardIds));
    return markCardsListedOnMarketplace(tx, audit, orgId, cardIds, MANAPOOL_MARKETPLACE_KEY, new Date());
  });
  for (const collectionGuid of marked.collectionGuids) emitCollectionCardsChanged(orgId, collectionGuid);
  return marked.collectionGuids;
}

export async function uploadReadyCopiesToManapool(
  c: Context<AppEnv>,
  scanIds: string[] | null,
): Promise<ManapoolUploadResult> {
  const orgId = c.get("orgId");
  const result = async (
    uploadedCopyCount: number,
    errorCode: ManapoolErrorCode | null,
    skipped: ManapoolUploadSkipped[] = [],
    delistedCopyCount = 0,
    changedCollectionGuids: string[] = [],
  ): Promise<ManapoolUploadResult> => ({
    status: await loadManapoolConnectionStatus(orgId, true),
    uploadedCopyCount,
    skipped,
    delistedCopyCount,
    changedCollectionGuids,
    errorCode,
  });
  return withManapoolInventoryLock(orgId, () => result(0, "uploadInProgress"), async () => {
    let listedQuantities: Map<string, number>;
    try {
      listedQuantities = await fetchManapoolListedQuantities(orgId);
    } catch (error) {
      const errorCode = manapoolErrorCodeOf(error);
      await recordManapoolUpload(orgId, 0, errorCode);
      return result(0, errorCode);
    }
    const delisted = await auditedQuery(c, (tx, audit) =>
      delistCopiesMissingFromManapool(tx, audit, orgId, listedQuantities),
    );
    announceManapoolDelisted(orgId, delisted);
    const ready = await authQuery(c.get("jwtClaims"), (tx) => loadManapoolReadyCopies(tx, orgId, scanIds));
    if (ready.kind === "needsUsdPricing") return result(0, "needsUsdPricing", [], delisted.delistedCopyCount, delisted.collectionGuids);
    const sent = await sendManapoolInventoryChanges(
      orgId,
      ready.plan.listings.map((listing) => ({
        key: listing.key,
        idKind: listing.idKind,
        item: manapoolInventoryUpdate(listing, listedQuantities),
        cardIds: listing.cardIds,
      })),
    );
    const uploadedCollectionGuids = await markUploaded(c, orgId, ready.plan.listings, sent.sentCardIds);
    await recordManapoolUpload(orgId, sent.sentCardIds.length, sent.errorCode);
    return result(sent.sentCardIds.length, sent.errorCode, ready.plan.skipped, delisted.delistedCopyCount, [
      ...new Set([...delisted.collectionGuids, ...uploadedCollectionGuids]),
    ]);
  });
}
