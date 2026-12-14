import type {
  TcgplayerRecentlyListed,
  TcgplayerHandListingItem,
  TcgplayerListing,
  TcgplayerListingMethod,
  TcgplayerPricesSentGroup,
  TcgplayerSyncMode,
} from "@magic-vault/shared";
import type { MESSAGE_TYPES, PANEL_COMMANDS } from "./constants";

export interface MaultConnection {
  apiKey: string;
}

export interface MaultCollection {
  id: string;
  name: string;
  game: string | null;
  card_count: number;
}

export interface PendingSync {
  csv: string;
  filename: string;
  mode: TcgplayerSyncMode;
  cardIdsToMarkListed: string[];
  pricesSent?: TcgplayerPricesSentGroup[];
  newCopyCount: number;
  priceUpdateCount: number;
  createdAt: string;
  isAttached: boolean;
}

export interface CachedListings {
  listings: TcgplayerListing[];
  fetchedAt: string;
}

export type ListingsCache = Record<string, CachedListings>;

export interface HandListing {
  method: Exclude<TcgplayerListingMethod, "csvImport">;
  mode: TcgplayerSyncMode;
  items: TcgplayerHandListingItem[];
  pricesSent?: (TcgplayerPricesSentGroup | null)[];
  currentIndex: number;
  createdAt: string;
  savingItemIndex?: number | null;
  savingStartedAt?: string | null;
  autoRunToken?: string | null;
}

export interface ListingLimitStatus {
  sellerLevel: number | null;
  listedQuantity: number;
  limit: number | null;
  remainingQuantity: number | null;
  nextCapacityAt: string | null;
}

export interface PanelCache {
  shortcuts: PanelShortcuts;
  recentlyListedBatches: TcgplayerRecentlyListed["batches"] | null;
}

export type PanelStatusTone = "info" | "success" | "error";


export type ExtensionMessage =
  | { type: typeof MESSAGE_TYPES.attachCsv }
  | { type: typeof MESSAGE_TYPES.markListed }
  | { type: typeof MESSAGE_TYPES.discardPendingSync }
  | { type: typeof MESSAGE_TYPES.markHandListingItemListed; itemIndex: number }
  | { type: typeof MESSAGE_TYPES.loadRecentlyListed }
  | { type: typeof MESSAGE_TYPES.loadShortcuts }
  | { type: typeof MESSAGE_TYPES.runCommand; command: string };

export type PanelCommand = (typeof PANEL_COMMANDS)[keyof typeof PANEL_COMMANDS];

export type PanelShortcuts = Partial<Record<PanelCommand, string>>;

export type AutofillFieldKind = "price" | "addQuantity" | "quantity";

export interface AutofillResult {
  ok: boolean;
  reason?: "conditionNotFound" | "priceFieldNotFound";
  filledQuantity?: boolean;
}

export interface MessageResult {
  ok: boolean;
  error?: string;
  count?: number;
}

export interface RecentlyListedResult {
  ok: boolean;
  recentlyListed?: TcgplayerRecentlyListed;
}

export interface AttachResult {
  ok: boolean;
  reason?: "noFileInput" | "severalFileInputs" | "noPendingSync";
}

export type ElementChild = Node | string | null | undefined | false;

export interface ElementOptions {
  className?: string;
  text?: string;
  attrs?: Record<string, string>;
  onClick?: (event: MouseEvent) => void;
}

export interface PopupState {
  connection: MaultConnection | null;
  collections: MaultCollection[];
  collectionId: string;
  mode: TcgplayerSyncMode;
  listingMethod: TcgplayerListingMethod;
  listings: TcgplayerListing[] | null;
  listingsFetchedAt: string | null;
  isRefreshing: boolean;
  pendingSync: PendingSync | null;
  handListing: HandListing | null;
  isLoading: boolean;
  isBusy: boolean;
  error: string | null;
  notice: string | null;
  draftApiKey: string;
  sellerLevel: number | null;
  recentlyListedBatches: TcgplayerRecentlyListed["batches"] | null;
  stockRemovals: MarketplaceStockRemovalRow[] | null;
  isMarkingStockRemoved: boolean;
}

export interface MarketplaceStockRemovalRow {
  removal_ids: string[];
  name: string;
  set_name: string | null;
  collector_number: string | null;
  condition: string;
  is_foil: boolean;
  language: string | null;
  quantity: number;
  reason: "removed" | "held";
  tcgplayer_product_id: string | null;
  seller_listing_url: string | null;
}
