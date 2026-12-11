import type { ManapoolErrorCode } from "@magic-vault/shared";
import { MANAPOOL_INVENTORY_UPDATE_MAX_ITEMS, MANAPOOL_PRODUCT_ID_KINDS } from "../constants/manapool";
import type { ManapoolInventoryChange, ManapoolSentChanges } from "../interfaces/manapool";
import { ManapoolRequestError, sendManapoolInventory } from "./client";
import { withManapoolAccessToken } from "./connection";

const orgIdsChangingInventory = new Set<string>();

export function manapoolErrorCodeOf(error: unknown): ManapoolErrorCode {
  if (error instanceof ManapoolRequestError) return error.errorCode;
  throw error;
}

export async function withManapoolInventoryLock<T>(
  orgId: string,
  whenBusy: () => Promise<T>,
  run: () => Promise<T>,
): Promise<T> {
  if (orgIdsChangingInventory.has(orgId)) return whenBusy();
  orgIdsChangingInventory.add(orgId);
  try {
    return await run();
  } finally {
    orgIdsChangingInventory.delete(orgId);
  }
}

export async function sendManapoolInventoryChanges(
  orgId: string,
  changes: ManapoolInventoryChange[],
): Promise<ManapoolSentChanges> {
  const sentKeys = new Set<string>();
  const sentCardIds: string[] = [];
  if (changes.length === 0) return { sentCardIds, errorCode: null };
  try {
    await withManapoolAccessToken(orgId, async (accessToken) => {
      for (const idKind of MANAPOOL_PRODUCT_ID_KINDS) {
        const remaining = changes.filter((change) => change.idKind === idKind && !sentKeys.has(change.key));
        for (let start = 0; start < remaining.length; start += MANAPOOL_INVENTORY_UPDATE_MAX_ITEMS) {
          const chunk = remaining.slice(start, start + MANAPOOL_INVENTORY_UPDATE_MAX_ITEMS);
          await sendManapoolInventory(
            accessToken,
            idKind,
            chunk.map((change) => change.item),
          );
          for (const change of chunk) {
            sentKeys.add(change.key);
            sentCardIds.push(...change.cardIds);
          }
        }
      }
    });
    return { sentCardIds, errorCode: null };
  } catch (error) {
    return { sentCardIds, errorCode: manapoolErrorCodeOf(error) };
  }
}
