import type {
  BusinessOverviewListingReadiness,
  BusinessOverviewMarketplaceListings,
  BusinessOverviewPreviousSales,
  BusinessOverviewSales,
  MarketplaceKey,
} from "@magic-vault/shared";

export interface BusinessMarketplaceOverviews {
  marketplaceListings: BusinessOverviewMarketplaceListings[];
  listingReadiness: BusinessOverviewListingReadiness;
}

export interface BusinessStockCounts {
  stockCardCount: number;
  agingCardCount: number;
}

export interface BusinessInventoryOverview {
  marketplaces: BusinessMarketplaceOverviews;
  stock: BusinessStockCounts;
}

export interface DailySalesRow extends Record<string, unknown> {
  day: string;
  card_count: number;
  revenue: string | number | null;
  cost_of_sold: string | number | null;
  costed_revenue: string | number | null;
  costed_count: number;
}

export interface BusinessSalesWindows {
  sales: BusinessOverviewSales;
  previousSales: BusinessOverviewPreviousSales;
}

export interface BusinessOverviewParts {
  includesReservations: boolean;
  includesMarketplaceListings: boolean;
  includesSalesChannels: boolean;
  workflow: BusinessWorkflowParts | null;
}

export interface BusinessWorkflowParts {
  includesPricingAttention: boolean;
  includesPriceWarnings: boolean;
  takeDownMarketplaces: MarketplaceKey[];
}

export interface BusinessWorkflowInput extends BusinessWorkflowParts {
  currency: string;
  stock: BusinessStockCounts;
  salesWindows: BusinessSalesWindows;
  includesSalesChannels: boolean;
}

export interface BoughtRow extends Record<string, unknown> {
  intake_count: number;
  card_count: number;
  paid_total: string | number | null;
  days_to_sell: string | number | null;
}
