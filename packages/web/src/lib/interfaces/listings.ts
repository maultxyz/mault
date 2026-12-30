import type {
  BusinessOverview,
  BusinessOverviewListingCollection,
  ListedCard,
  ListedCardsQuery,
  ListedCardsPage,
  Marketplace,
  MarketplacePriceUpdates,
  MarketplaceStatus,
} from "@magic-vault/shared";

export interface MarketplaceListingRow {
  marketplace: Marketplace;
  listedCardCount: number;
  recentlyListedCardCount: number;
  readyCardCount: number;
  listedPath: string | null;
  priceUpdateCount: number | null;
  status: MarketplaceStatus | null;
}

export interface MarketplaceListingRowsInput {
  marketplaces: readonly Marketplace[];
  overview: BusinessOverview;
  priceUpdates: MarketplacePriceUpdates | null;
  statuses: readonly MarketplaceStatus[] | null;
}

export interface CollectionListingRow extends BusinessOverviewListingCollection {
  readyPath: string;
  notReadyPath: string;
  listedPath: string | null;
}

export interface ListingsMarketplacesProps {
  rows: MarketplaceListingRow[];
  showsActivity: boolean;
  showsPriceUpdates: boolean;
}

export interface ListingsCollectionsProps {
  rows: CollectionListingRow[];
}

export interface ListingsTakeDownProps {
  statuses: MarketplaceStatus[];
  canManage: boolean;
}

export interface ListingsOverviewProps {
  overview: BusinessOverview;
}

export interface MarketplaceListingActionsProps {
  row: MarketplaceListingRow;
}

export interface ListingCountProps {
  count: number;
  path: string | null;
  label: string;
}

export interface TakeDownCountProps {
  status: MarketplaceStatus | null;
}

export type ListedCardsFilters = Omit<ListedCardsQuery, "page">;

export interface ListedCardsFilterControlsProps {
  filters: ListedCardsFilters;
  onChange: (filters: Partial<ListedCardsFilters>) => void;
}

export interface ListedCardsResultsProps {
  filters: ListedCardsFilters;
  onClearFilters: () => void;
}

export interface ListedCardsListProps {
  data: ListedCardsPage;
  onOpen: (card: ListedCard) => void;
}

export interface ManapoolListReadyButtonProps {
  readyCardCount: number;
}
