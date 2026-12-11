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
import { MANAPOOL_INVENTORY_UPDATE_MAX_ITEMS } from "../constants/manapool";
import type { ManapoolListingDraft, ManapoolProductIdKind, ManapoolSentListings } from "../interfaces/manapool";
import { markCardsListedOnMarketplace } from "../marketplace-listings";
import { emitCollectionCardsChanged } from "../session-stream";
import { fetchManapoolSingles, ManapoolRequestError, sendManapoolInventory } from "./client";
import { loadManapoolConnectionStatus, recordManapoolUpload, withManapoolAccessToken } from "./connection";
import { manapoolInventoryUpdate, manapoolListedQuantities } from "./listings";
import { loadManapoolReadyCopies } from "./ready-copies";

const uploadingOrgIds = new Set<string>();
const PRODUCT_ID_KINDS: ManapoolProductIdKind[] = ["tcgplayer_id", "scryfall_id"];

function errorCodeOf(error: unknown): ManapoolErrorCode {
  if (error instanceof ManapoolRequestError) return error.errorCode;
  throw error;
}

async function sendListings(orgId: string, listings: ManapoolListingDraft[]): Promise<ManapoolSentListings> {
  const uploadedKeys = new Set<string>();
  const uploadedCardIds: string[] = [];
  let listedQuantities: Map<string, number> | null = null;
  try {
    await withManapoolAccessToken(orgId, async (accessToken) => {
      listedQuantities ??= manapoolListedQuantities(await fetchManapoolSingles(accessToken));
      for (const idKind of PRODUCT_ID_KINDS) {
        const remaining = listings.filter((listing) => listing.idKind === idKind && !uploadedKeys.has(listing.key));
        for (let start = 0; start < remaining.length; start += MANAPOOL_INVENTORY_UPDATE_MAX_ITEMS) {
          const chunk = remaining.slice(start, start + MANAPOOL_INVENTORY_UPDATE_MAX_ITEMS);
          const quantities = listedQuantities;
          await sendManapoolInventory(
            accessToken,
            idKind,
            chunk.map((listing) => manapoolInventoryUpdate(listing, quantities)),
          );
          for (const listing of chunk) {
            uploadedKeys.add(listing.key);
            uploadedCardIds.push(...listing.cardIds);
          }
        }
      }
    });
    return { uploadedCardIds, errorCode: null };
  } catch (error) {
    return { uploadedCardIds, errorCode: errorCodeOf(error) };
  }
}

async function markUploaded(c: Context<AppEnv>, orgId: string, cardIds: string[]): Promise<void> {
  if (cardIds.length === 0) return;
  const marked = await auditedQuery(c, (tx, audit) =>
    markCardsListedOnMarketplace(tx, audit, orgId, cardIds, MANAPOOL_MARKETPLACE_KEY, new Date()),
  );
  for (const collectionGuid of marked.collectionGuids) emitCollectionCardsChanged(orgId, collectionGuid);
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
  ): Promise<ManapoolUploadResult> => ({
    status: await loadManapoolConnectionStatus(orgId, true),
    uploadedCopyCount,
    skipped,
    errorCode,
  });
  if (uploadingOrgIds.has(orgId)) return result(0, "uploadInProgress");
  uploadingOrgIds.add(orgId);
  try {
    const ready = await authQuery(c.get("jwtClaims"), (tx) => loadManapoolReadyCopies(tx, orgId, scanIds));
    if (ready.kind === "needsUsdPricing") return result(0, "needsUsdPricing");
    const sent: ManapoolSentListings =
      ready.plan.listings.length === 0
        ? { uploadedCardIds: [], errorCode: null }
        : await sendListings(orgId, ready.plan.listings);
    await markUploaded(c, orgId, sent.uploadedCardIds);
    await recordManapoolUpload(orgId, sent.uploadedCardIds.length, sent.errorCode);
    return result(sent.uploadedCardIds.length, sent.errorCode, ready.plan.skipped);
  } finally {
    uploadingOrgIds.delete(orgId);
  }
}
