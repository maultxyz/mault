import type { TcgplayerListingMethod, TcgplayerSyncMode } from "@magic-vault/shared";
import { STORAGE_KEYS, TCGPLAYER_CSV_IMPORT_MIN_SELLER_LEVEL } from "./constants";
import { tcgplayerListingsWithCardsListed } from "../../../shared/src/tcgplayer-listings";
import type {
  CachedListings,
  HandListing,
  ListingsCache,
  MaultCollection,
  MaultConnection,
  PanelCache,
  PendingSync,
} from "./interfaces";

async function read<T>(key: string): Promise<T | null> {
  const stored = await chrome.storage.local.get(key);
  return (stored[key] as T | undefined) ?? null;
}

export const loadConnection = () => read<MaultConnection>(STORAGE_KEYS.connection);
export const saveConnection = (connection: MaultConnection) =>
  chrome.storage.local.set({ [STORAGE_KEYS.connection]: connection });
export const clearConnection = () =>
  chrome.storage.local.remove([
    STORAGE_KEYS.connection,
    STORAGE_KEYS.pendingSync,
    STORAGE_KEYS.handListing,
    STORAGE_KEYS.listingsCache,
    STORAGE_KEYS.collections,
    STORAGE_KEYS.collection,
    STORAGE_KEYS.panelCache,
  ]);

export const loadCachedCollections = () => read<MaultCollection[]>(STORAGE_KEYS.collections);
export const saveCachedCollections = (collections: MaultCollection[]) =>
  chrome.storage.local.set({ [STORAGE_KEYS.collections]: collections });

const loadListingsCache = async () => (await read<ListingsCache>(STORAGE_KEYS.listingsCache)) ?? {};

export const loadCachedListings = async (collectionId: string): Promise<CachedListings | null> =>
  (await loadListingsCache())[collectionId] ?? null;

export async function saveCachedListings(collectionId: string, cachedListings: CachedListings) {
  const cache = await loadListingsCache();
  await chrome.storage.local.set({ [STORAGE_KEYS.listingsCache]: { ...cache, [collectionId]: cachedListings } });
}

export async function markCachedCardsListed(cardIds: string[]) {
  if (cardIds.length === 0) return;
  const cache = await loadListingsCache();
  const updated = Object.fromEntries(
    Object.entries(cache).map(([collectionId, cached]) => [
      collectionId,
      { ...cached, listings: tcgplayerListingsWithCardsListed(cached.listings, cardIds) },
    ]),
  );
  await chrome.storage.local.set({ [STORAGE_KEYS.listingsCache]: updated });
}

export const loadPendingSync = () => read<PendingSync>(STORAGE_KEYS.pendingSync);
export const savePendingSync = (pendingSync: PendingSync) =>
  chrome.storage.local.set({ [STORAGE_KEYS.pendingSync]: pendingSync });
export const clearPendingSync = () => chrome.storage.local.remove(STORAGE_KEYS.pendingSync);

export const loadHandListing = () => read<HandListing>(STORAGE_KEYS.handListing);
export const saveHandListing = (handListing: HandListing) =>
  chrome.storage.local.set({ [STORAGE_KEYS.handListing]: handListing });
export const clearHandListing = () => chrome.storage.local.remove(STORAGE_KEYS.handListing);

export const loadPanelCollapsed = async () => (await read<boolean>(STORAGE_KEYS.panelCollapsed)) ?? false;
export const savePanelCollapsed = (isCollapsed: boolean) =>
  chrome.storage.local.set({ [STORAGE_KEYS.panelCollapsed]: isCollapsed });

export const loadCachedPanelData = () => read<PanelCache>(STORAGE_KEYS.panelCache);
export const saveCachedPanelData = (panelCache: PanelCache) =>
  chrome.storage.local.set({ [STORAGE_KEYS.panelCache]: panelCache });

export const loadSellerLevel = () => read<number>(STORAGE_KEYS.sellerLevel);
export const saveSellerLevel = (sellerLevel: number) =>
  chrome.storage.local.set({ [STORAGE_KEYS.sellerLevel]: sellerLevel });

export const loadSelectedCollection = async () => (await read<string>(STORAGE_KEYS.collection)) ?? "";
export const saveSelectedCollection = (collectionId: string) =>
  chrome.storage.local.set({ [STORAGE_KEYS.collection]: collectionId });

export const loadMode = async (): Promise<TcgplayerSyncMode> =>
  (await read<TcgplayerSyncMode>(STORAGE_KEYS.mode)) ?? "listAndPrice";
export const saveMode = (mode: TcgplayerSyncMode) => chrome.storage.local.set({ [STORAGE_KEYS.mode]: mode });

export async function loadListingMethod(): Promise<TcgplayerListingMethod> {
  const [listingMethod, sellerLevel] = await Promise.all([
    read<TcgplayerListingMethod>(STORAGE_KEYS.listingMethod),
    loadSellerLevel(),
  ]);
  if (listingMethod) return listingMethod;
  return sellerLevel != null && sellerLevel < TCGPLAYER_CSV_IMPORT_MIN_SELLER_LEVEL ? "autofill" : "csvImport";
}
export const saveListingMethod = (listingMethod: TcgplayerListingMethod) =>
  chrome.storage.local.set({ [STORAGE_KEYS.listingMethod]: listingMethod });
