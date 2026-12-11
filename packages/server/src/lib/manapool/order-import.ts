import type { ManapoolErrorCode, ManapoolOrderImportResult } from "@magic-vault/shared";
import type { Context } from "hono";
import type { AppEnv } from "../../middleware/auth";
import { auditedQuery } from "../audit/audited-query";
import type { ManapoolOrder } from "../interfaces/manapool";
import { ManapoolRequestError } from "./client";
import { announceManapoolDelisted, delistCopiesMissingFromManapool, fetchManapoolListedQuantities } from "./listing-check";
import { loadManapoolConnectionStatus } from "./connection";
import { canImportManapoolOrders, loadNewManapoolOrders, recordManapoolOrderImport } from "./order-sync";
import { createManapoolOrderPick } from "./orders";

export async function importManapoolOrdersToShip(c: Context<AppEnv>): Promise<ManapoolOrderImportResult> {
  const orgId = c.get("orgId");
  const result = async (
    importedOrderCount: number,
    errorCode: ManapoolErrorCode | null,
    delistedCopyCount = 0,
    changedCollectionGuids: string[] = [],
  ): Promise<ManapoolOrderImportResult> => ({
    status: await loadManapoolConnectionStatus(orgId, true),
    importedOrderCount,
    delistedCopyCount,
    changedCollectionGuids,
    errorCode,
  });
  if (!(await canImportManapoolOrders(orgId))) return result(0, "ordersNotAllowed");
  let orders: ManapoolOrder[];
  try {
    orders = await loadNewManapoolOrders(orgId, null);
  } catch (error) {
    if (!(error instanceof ManapoolRequestError)) throw error;
    await recordManapoolOrderImport(orgId, 0, error.errorCode);
    return result(0, error.errorCode);
  }
  const importedOrderCount =
    orders.length === 0
      ? 0
      : await auditedQuery(c, async (tx, audit) => {
          let created = 0;
          for (const order of orders) {
            if (await createManapoolOrderPick(tx, audit, orgId, c.get("userId"), order)) created += 1;
          }
          return created;
        });
  await recordManapoolOrderImport(orgId, importedOrderCount, null);
  let listedQuantities: Map<string, number>;
  try {
    listedQuantities = await fetchManapoolListedQuantities(orgId);
  } catch (error) {
    if (!(error instanceof ManapoolRequestError)) throw error;
    return result(importedOrderCount, error.errorCode);
  }
  const delisted = await auditedQuery(c, (tx, audit) =>
    delistCopiesMissingFromManapool(tx, audit, orgId, listedQuantities),
  );
  announceManapoolDelisted(orgId, delisted);
  return result(importedOrderCount, null, delisted.delistedCopyCount, delisted.collectionGuids);
}
