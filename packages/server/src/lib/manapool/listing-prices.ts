import { MANAPOOL_MARKETPLACE_KEY } from "@magic-vault/shared";
import type { Transaction } from "../../db";
import type { ManapoolListingDraft } from "../interfaces/manapool";
import { recordMarketplaceSentPrices } from "../marketplace-listings";

export async function recordManapoolSentPrices(
  tx: Transaction,
  orgId: string,
  listings: ManapoolListingDraft[],
  sentCardIds: ReadonlySet<string>,
): Promise<void> {
  await recordMarketplaceSentPrices(
    tx,
    orgId,
    MANAPOOL_MARKETPLACE_KEY,
    listings.map((listing) => ({
      cardIds: listing.cardIds.filter((cardId) => sentCardIds.has(cardId)),
      price: listing.priceCents / 100,
    })),
  );
}
