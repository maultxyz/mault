import {
  MANAPOOL_MARKETPLACE_KEY,
  type ManapoolErrorCode,
  type ManapoolListingCheckResult,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { db, type Transaction } from "../../db";
import type { AppEnv } from "../../middleware/auth";
import { automaticAuditRecorder } from "../audit/audit-log";
import { auditedQuery } from "../audit/audited-query";
import type { AuditRecorder } from "../interfaces/audit";
import type { ManapoolDelisted } from "../interfaces/manapool";
import { unmarkCardsListedOnMarketplace } from "../marketplace-listings";
import { emitCollectionCardsChanged } from "../session-stream";
import { fetchManapoolSingles, ManapoolRequestError } from "./client";
import { loadManapoolConnectionStatus, recordManapoolError, withManapoolAccessToken } from "./connection";
import { manapoolCopiesMissingFromInventory, manapoolListedQuantities } from "./listings";
import { loadManapoolListedCards } from "./ready-copies";

export function fetchManapoolListedQuantities(orgId: string): Promise<Map<string, number>> {
  return withManapoolAccessToken(orgId, async (accessToken) =>
    manapoolListedQuantities(await fetchManapoolSingles(accessToken)),
  );
}

export async function delistCopiesMissingFromManapool(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  listedQuantities: ReadonlyMap<string, number>,
): Promise<ManapoolDelisted> {
  const missingCardIds = manapoolCopiesMissingFromInventory(await loadManapoolListedCards(tx, orgId), listedQuantities);
  const delisted = await unmarkCardsListedOnMarketplace(tx, audit, orgId, missingCardIds, MANAPOOL_MARKETPLACE_KEY);
  return { delistedCopyCount: delisted.updated, collectionGuids: delisted.collectionGuids };
}

export function announceManapoolDelisted(orgId: string, delisted: ManapoolDelisted): void {
  for (const collectionGuid of delisted.collectionGuids) emitCollectionCardsChanged(orgId, collectionGuid);
}

export async function checkManapoolListingsAutomatically(orgId: string): Promise<number> {
  const listedQuantities = await fetchManapoolListedQuantities(orgId);
  const delisted = await db.transaction((tx) =>
    delistCopiesMissingFromManapool(tx, automaticAuditRecorder(tx, orgId), orgId, listedQuantities),
  );
  announceManapoolDelisted(orgId, delisted);
  return delisted.delistedCopyCount;
}

export async function checkManapoolListingsForRequest(c: Context<AppEnv>): Promise<ManapoolListingCheckResult> {
  const orgId = c.get("orgId");
  const result = async (
    delistedCopyCount: number,
    errorCode: ManapoolErrorCode | null,
    changedCollectionGuids: string[] = [],
  ): Promise<ManapoolListingCheckResult> => ({
    status: await loadManapoolConnectionStatus(orgId, true),
    delistedCopyCount,
    changedCollectionGuids,
    errorCode,
  });
  let listedQuantities: Map<string, number>;
  try {
    listedQuantities = await fetchManapoolListedQuantities(orgId);
  } catch (error) {
    if (!(error instanceof ManapoolRequestError)) throw error;
    await recordManapoolError(orgId, error.errorCode);
    return result(0, error.errorCode);
  }
  const delisted = await auditedQuery(c, (tx, audit) =>
    delistCopiesMissingFromManapool(tx, audit, orgId, listedQuantities),
  );
  announceManapoolDelisted(orgId, delisted);
  return result(delisted.delistedCopyCount, null, delisted.collectionGuids);
}
