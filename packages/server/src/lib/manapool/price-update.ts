import {
  MANAPOOL_MARKETPLACE_KEY,
  type ManapoolErrorCode,
  type MarketplacePriceUpdateErrorCode,
  type MarketplacePriceUpdateOutcome,
} from "@magic-vault/shared";
import type { Context } from "hono";
import { authQuery } from "../../db";
import type { AppEnv } from "../../middleware/auth";
import { auditedQuery } from "../audit/audited-query";
import { hasManapoolConnection, recordManapoolError } from "./connection";
import { sendManapoolInventoryChanges, withManapoolInventoryLock } from "./inventory-send";
import { recordManapoolSentPrices } from "./listing-prices";
import { manapoolListingsWithChangedPrices, manapoolPriceUpdate } from "./listings";
import { loadManapoolListedCopies } from "./ready-copies";

function priceUpdateErrorCode(errorCode: ManapoolErrorCode): MarketplacePriceUpdateErrorCode {
  if (errorCode === "uploadInProgress") return "busy";
  if (errorCode === "reconnectNeeded" || errorCode === "rateLimited" || errorCode === "needsUsdPricing") {
    return errorCode;
  }
  return "unavailable";
}

export async function updateManapoolPrices(c: Context<AppEnv>): Promise<MarketplacePriceUpdateOutcome | null> {
  const orgId = c.get("orgId");
  if (!(await hasManapoolConnection(orgId))) return null;
  const outcome = (updatedCopyCount: number, errorCode: ManapoolErrorCode | null): MarketplacePriceUpdateOutcome => ({
    marketplace: MANAPOOL_MARKETPLACE_KEY,
    updatedCopyCount,
    errorCode: errorCode ? priceUpdateErrorCode(errorCode) : null,
  });
  return withManapoolInventoryLock(orgId, async () => outcome(0, "uploadInProgress"), async () => {
    const listed = await authQuery(c.get("jwtClaims"), (tx) => loadManapoolListedCopies(tx, orgId));
    if (listed.kind === "needsUsdPricing") return outcome(0, "needsUsdPricing");
    const changed = manapoolListingsWithChangedPrices(listed.listings, listed.sentPrices);
    const sent = await sendManapoolInventoryChanges(
      orgId,
      changed.map((listing) => ({
        key: listing.key,
        idKind: listing.idKind,
        item: manapoolPriceUpdate(listing),
        cardIds: listing.cardIds,
      })),
    );
    const sentCardIds = new Set(sent.sentCardIds);
    if (sentCardIds.size > 0) {
      await auditedQuery(c, (tx) => recordManapoolSentPrices(tx, orgId, changed, sentCardIds));
    }
    if (sent.errorCode) await recordManapoolError(orgId, sent.errorCode);
    return outcome(sentCardIds.size, sent.errorCode);
  });
}
