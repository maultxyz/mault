import {
  PUBLIC_API_KEY_HEADER,
  PUBLIC_API_TCGPLAYER_LISTED_MAX,
  PUBLIC_API_TCGPLAYER_PRICES_SENT_MAX,
} from "../../../shared/src/constants/api-keys.constant";
import type {
  TcgplayerListing,
  TcgplayerPricesSentGroup,
  TcgplayerRecentlyListed,
} from "../../../shared/src/interfaces/tcgplayer-listings.interface";
import { RECENTLY_LISTED_TIMEOUT_MS } from "./constants";
import { MaultApiError } from "./errors";
import { batchPricesSent } from "./prices-sent";
import type { MarketplaceStockRemovalRow, MaultCollection, MaultConnection } from "./interfaces";
import {
  MARKETPLACE_STOCK_REMOVAL_IDS_MAX,
  TCGPLAYER_MARKETPLACE_KEY,
} from "../../../shared/src/constants/marketplaces.constant";
import { maultApiUrl } from "./urls";

async function request<T>(connection: MaultConnection, path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(maultApiUrl(path), {
      ...init,
      headers: {
        Accept: "application/json",
        [PUBLIC_API_KEY_HEADER]: connection.apiKey,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
  } catch {
    throw new MaultApiError(0, null);
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { details?: string } | null;
    throw new MaultApiError(response.status, body?.details ?? null);
  }
  return (await response.json()) as T;
}

export async function listCollections(connection: MaultConnection): Promise<MaultCollection[]> {
  const result = await request<{ data: MaultCollection[] }>(connection, "/collections");
  return result.data;
}

export async function listTcgplayerListings(
  connection: MaultConnection,
  collectionId: string,
): Promise<TcgplayerListing[]> {
  const query = collectionId ? `?collection=${encodeURIComponent(collectionId)}` : "";
  const result = await request<{ data: TcgplayerListing[] }>(connection, `/tcgplayer/listings${query}`);
  return result.data;
}

export function getTcgplayerRecentlyListed(connection: MaultConnection): Promise<TcgplayerRecentlyListed> {
  return request<TcgplayerRecentlyListed>(connection, "/tcgplayer/listings/recently-listed", {
    signal: AbortSignal.timeout(RECENTLY_LISTED_TIMEOUT_MS),
  });
}

export async function markTcgplayerListed(
  connection: MaultConnection,
  cardIds: string[],
): Promise<number> {
  let updated = 0;
  for (let start = 0; start < cardIds.length; start += PUBLIC_API_TCGPLAYER_LISTED_MAX) {
    const result = await request<{ updated: number }>(connection, "/tcgplayer/listings/listed", {
      method: "POST",
      body: JSON.stringify({ card_ids: cardIds.slice(start, start + PUBLIC_API_TCGPLAYER_LISTED_MAX) }),
    });
    updated += result.updated;
  }
  return updated;
}

export async function recordTcgplayerPricesSent(
  connection: MaultConnection,
  groups: TcgplayerPricesSentGroup[],
): Promise<number> {
  let updated = 0;
  for (const batch of batchPricesSent(groups, PUBLIC_API_TCGPLAYER_PRICES_SENT_MAX)) {
    const result = await request<{ updated: number }>(connection, "/tcgplayer/listings/prices-sent", {
      method: "POST",
      body: JSON.stringify({ prices: batch }),
    });
    updated += result.updated;
  }
  return updated;
}

export async function listTcgplayerStockRemovals(connection: MaultConnection): Promise<MarketplaceStockRemovalRow[] | null> {
  try {
    const result = await request<{ data: MarketplaceStockRemovalRow[] }>(
      connection,
      `/marketplace-stock-removals?marketplace=${TCGPLAYER_MARKETPLACE_KEY}`,
    );
    return result.data;
  } catch (error) {
    if (error instanceof MaultApiError && (error.status === 403 || error.status === 404)) return null;
    throw error;
  }
}

export async function markTcgplayerStockRemoved(connection: MaultConnection, removalIds: string[]): Promise<number> {
  let removed = 0;
  for (let start = 0; start < removalIds.length; start += MARKETPLACE_STOCK_REMOVAL_IDS_MAX) {
    const result = await request<{ removed: number }>(connection, "/marketplace-stock-removals/removed", {
      method: "POST",
      body: JSON.stringify({
        marketplace: TCGPLAYER_MARKETPLACE_KEY,
        removal_ids: removalIds.slice(start, start + MARKETPLACE_STOCK_REMOVAL_IDS_MAX),
      }),
    });
    removed += result.removed;
  }
  return removed;
}
