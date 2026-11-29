import { getTcgplayerRecentlyListed, markTcgplayerListed, recordTcgplayerPricesSent } from "./api";
import { errorMessage } from "./errors";
import { withItemStatus } from "./hand-listing";
import { pricesSentForHandListingItem } from "./prices-sent";
import type { MessageResult, RecentlyListedResult } from "./interfaces";
import {
  clearPendingSync,
  loadConnection,
  loadHandListing,
  loadPendingSync,
  markCachedCardsListed,
  saveHandListing,
} from "./storage";

export async function confirmHandListingItem(itemIndex: number): Promise<MessageResult> {
  const [connection, handListing] = await Promise.all([loadConnection(), loadHandListing()]);
  const item = handListing?.items[itemIndex];
  if (!connection || !handListing || !item) return { ok: false };
  try {
    const count =
      item.cardIdsToMarkListed.length > 0 ? await markTcgplayerListed(connection, item.cardIdsToMarkListed) : 0;
    await markCachedCardsListed(item.cardIdsToMarkListed);
    const pricesSent = pricesSentForHandListingItem(handListing, itemIndex);
    if (pricesSent.length > 0) await recordTcgplayerPricesSent(connection, pricesSent);
    await saveHandListing(withItemStatus(handListing, itemIndex, "listed"));
    return { ok: true, count };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function loadRecentlyListed(): Promise<RecentlyListedResult> {
  const connection = await loadConnection();
  if (!connection) return { ok: false };
  try {
    return { ok: true, recentlyListed: await getTcgplayerRecentlyListed(connection) };
  } catch {
    return { ok: false };
  }
}

export async function confirmPendingSync(): Promise<MessageResult> {
  const [connection, pendingSync] = await Promise.all([loadConnection(), loadPendingSync()]);
  if (!connection || !pendingSync) return { ok: false };
  try {
    const count =
      pendingSync.cardIdsToMarkListed.length > 0
        ? await markTcgplayerListed(connection, pendingSync.cardIdsToMarkListed)
        : 0;
    await markCachedCardsListed(pendingSync.cardIdsToMarkListed);
    if (pendingSync.pricesSent?.length) await recordTcgplayerPricesSent(connection, pendingSync.pricesSent);
    await clearPendingSync();
    return { ok: true, count };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
