import type { CardCondition } from "./card-condition.interface";
import type { UnmatchedExportCard } from "./card-export.interface";
import type {
  LISTED_CARD_SORTS,
  MARKETPLACES,
  MARKETPLACE_ACTIVITY_KINDS,
  MARKETPLACE_INTEGRATION_METHODS,
  MARKETPLACE_SETTINGS_ERROR_CODES,
  MARKETPLACE_STOCK_REMOVAL_REASONS,
  MARKETPLACE_LISTING_STATES,
  MARKETPLACE_PRICE_UPDATE_ERROR_CODES,
} from "../constants/marketplaces.constant";

export type Marketplace = (typeof MARKETPLACES)[number];

export type MarketplaceKey = Marketplace["key"];

export type MarketplaceListedTag = Marketplace["listedTag"];

export type MarketplaceListingState = (typeof MARKETPLACE_LISTING_STATES)[number];

export type CardMarketplaceListings = Partial<Record<MarketplaceKey, string>>;

export type CardMarketplaceSentPrices = Partial<Record<MarketplaceKey, number>>;

export type MarketplacePriceUpdateErrorCode = (typeof MARKETPLACE_PRICE_UPDATE_ERROR_CODES)[number];

export interface MarketplacePriceUpdateOutcome {
  marketplace: MarketplaceKey;
  updatedCopyCount: number;
  errorCode: MarketplacePriceUpdateErrorCode | null;
}

export interface MarketplacePriceUpdateResult {
  outcomes: MarketplacePriceUpdateOutcome[];
}

export interface MarketplacePriceUpdateNotice {
  key: string;
  marketplace?: MarketplaceKey;
  count?: number;
}

export interface MarketplacePriceUpdateSummary {
  tone: "success" | "neutral" | "error";
  notices: MarketplacePriceUpdateNotice[];
}

export interface MarketplaceListingFilter {
  marketplace: MarketplaceKey;
  state: MarketplaceListingState;
}

export interface CardMarketplaceListing {
  marketplace: Marketplace;
  listedAt: string;
}

export type MarketplaceIntegrationMethod = (typeof MARKETPLACE_INTEGRATION_METHODS)[number];

export type MarketplaceActivityKind = (typeof MARKETPLACE_ACTIVITY_KINDS)[number];

export type MarketplaceStockRemovalReason = (typeof MARKETPLACE_STOCK_REMOVAL_REASONS)[number];

export type MarketplaceSettingsErrorCode = (typeof MARKETPLACE_SETTINGS_ERROR_CODES)[number];

export interface MarketplaceActivity {
  lastSucceededAt: string | null;
  lastFailedAt: string | null;
  lastErrorCode: string | null;
}

export type MarketplaceActivities = Partial<Record<MarketplaceActivityKind, MarketplaceActivity>>;

export interface MarketplaceStatus {
  marketplace: MarketplaceKey;
  isLinked: boolean | null;
  syncsStock: boolean;
  pendingStockRemovalCount: number;
  activities: MarketplaceActivities;
}

export interface MarketplaceStatusList {
  canManage: boolean;
  marketplaces: MarketplaceStatus[];
}

export interface MarketplaceSettingsInput {
  syncsStock: boolean;
}

export interface MarketplaceSettingsResult {
  errorCode: MarketplaceSettingsErrorCode | null;
  status: MarketplaceStatusList;
}

export interface MarketplaceStockRemoval {
  removalIds: string[];
  marketplace: MarketplaceKey;
  name: string;
  setName: string | null;
  collectorNumber: string | null;
  condition: CardCondition;
  isFoil: boolean;
  language: string | null;
  quantity: number;
  reason: MarketplaceStockRemovalReason;
  tcgplayerProductId: string | null;
  sellerListingUrl: string | null;
  queuedAt: string;
}

export interface MarketplaceStockRemovalList {
  removals: MarketplaceStockRemoval[];
  totalCount: number;
}

export interface MarketplaceStockRemovedInput {
  removalIds: string[];
}

export interface MarketplaceStockRemovedResult {
  removedCount: number;
}

export interface MarketplaceStockSyncResult {
  removedCount: number;
  errorCode: string | null;
}

export type ListedCardSort = (typeof LISTED_CARD_SORTS)[number];

export interface ListedCardsQuery {
  search: string;
  marketplace: MarketplaceKey | null;
  collectionGuid: string | null;
  sort: ListedCardSort;
  page: number;
}

export interface ListedCardListing {
  marketplace: MarketplaceKey;
  listedAt: string;
  sentPrice: number | null;
}

export interface ListedCard {
  scanId: string;
  collectionGuid: string;
  collectionName: string;
  name: string;
  setName: string;
  collectorNumber: string;
  imageUrl: string | null;
  largeImageUrl: string | null;
  isFoil: boolean;
  foilType: string | null;
  stamp: string | null;
  condition: CardCondition | null;
  language: string | null;
  locationGuid: string | null;
  locationName: string | null;
  sellPrice: number | null;
  listings: ListedCardListing[];
}

export interface ListedCardsPage {
  currency: string;
  cards: ListedCard[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MarketplaceSentPriceGroup {
  scanIds: string[];
  price: number;
}

export interface MarketplacePriceFile {
  marketplace: MarketplaceKey;
  csv: string;
  filename: string;
  copyCount: number;
  sentPrices: MarketplaceSentPriceGroup[];
  unmatchedCards: UnmatchedExportCard[];
}

export interface MarketplacePriceFileSent {
  updatedCopyCount: number;
}
