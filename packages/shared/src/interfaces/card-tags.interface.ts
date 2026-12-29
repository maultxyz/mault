import type { CARD_TAGS, EXPORT_STATUS_FILTERS, LISTING_READINESS_FILTERS } from "../constants/card-tags.constant";
import type { CardMarketplaceListings } from "./marketplaces.interface";

export type CardTag = (typeof CARD_TAGS)[number];

export interface CardTagsChangedEvent {
  scanIds: string[];
  tags: CardTag[];
  enabled: boolean;
}

export interface CardTagFlags {
  isDownloaded?: boolean;
  reviewed?: boolean;
  autoReviewed?: boolean;
  corrected?: boolean;
  lowConfidenceMatch?: boolean;
  marketplaceListings?: CardMarketplaceListings;
  isReadyToList?: boolean;
}

export type ListingReadinessFilter = (typeof LISTING_READINESS_FILTERS)[number];
export type ExportStatusFilter = (typeof EXPORT_STATUS_FILTERS)[number];

export type CardTagNameKey = CardTag | "autoReviewed";
