import type { PublicLookingForSource } from "@/lib/interfaces/looking-for-list";
import type {
  ShareLinkPurpose,
  PublicCard,
  PublicCardBrowseInfo,
  ShopLogos,
  PublicCardDetail,
  PublicCardFacets,
  PublicCardFilters,
  PublicCardGame,
  PublicCardPage,
  PublicCardSort,
} from "@magic-vault/shared";
import type { ScanStats, SessionMonitorState } from "@/lib/interfaces/scanner";
import type { TradeOfferLink } from "@/lib/interfaces/trade-offers";
import type { Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";

export type PublicCardsErrorKind = "notFound" | "unavailable";

export type PublicCatalogMode = "reserve" | "trade";

export interface PublicCartCardProps {
  entry: PublicCard;
  priceLabel: ReactNode;
  status?: ReactNode;
  onRemove: () => void;
}

export interface PublicComposerHeaderProps {
  title: string;
  description: string;
  isVisible: boolean;
  onBack: () => void;
  emptyLabel: string;
  onEmpty: (() => void) | null;
}

export interface PublicComposerEmptyProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
}

export interface PublicCardsRequest {
  page: number;
  pageSize: number;
  sort: PublicCardSort;
  search: string;
  gameKey: string | null;
  filters: PublicCardFilters;
}

export interface PublicCardsSource {
  basePath: string;
  linkParams: Record<string, string>;
}

export interface PublicCardBrowserProps {
  source: PublicCardsSource;
  title: string;
  info: PublicCardBrowseInfo;
  resultsNote?: ReactNode;
  resultsTop?: ReactNode;
  sidebarBottom?: ReactNode;
  lookingForSource?: PublicLookingForSource;
  tradeOfferLink?: TradeOfferLink;
  reservationHoldDays?: number | null;
  reservationsRequireAccount?: boolean;
  reservationsAreKiosk?: boolean;
  reservationPolicy?: string;
}

export interface PublicCardGameSwitcherProps {
  games: PublicCardGame[];
  selectedGameKey: string;
  onChange: (gameKey: string) => void;
}

export interface PublicCardResultsProps {
  info: PublicCardBrowseInfo;
  page: PublicCardPage | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onOpenCard: (scanId: string) => void;
  noResults: ReactNode;
}

export interface PublicPageBrandProps {
  title: string;
  shopLogos: ShopLogos | undefined;
  shopPhotoUrl: string | null;
  cardCount: number;
  profileUrl?: string;
}

export interface PublicCardAppliedFilter {
  key: string;
  name: string;
  value: string;
  remove: () => void;
}

export interface PublicCardAppliedFiltersOptions {
  filters: PublicCardFilters;
  facets: PublicCardFacets | undefined;
  gameKey: string | null;
  onFiltersChange: (filters: PublicCardFilters) => void;
  onClearPrice: () => void;
}

export interface PublicCardResultsToolbarProps {
  total: number | undefined;
  appliedFilters: PublicCardAppliedFilter[];
  onClearFilters: () => void;
  onOpenFilters: () => void;
  sort: PublicCardSort;
  sorts: readonly PublicCardSort[];
  onSortChange: (sort: PublicCardSort) => void;
  gameSwitcher: ReactNode;
}

export interface PublicCardNoResultsProps {
  source: PublicCardsSource;
  search: string;
  games: PublicCardGame[];
  shownGameKey: string | null;
  suggestsOtherGames: boolean;
  activeFilterCount: number;
  onClearFilters: () => void;
  onClearSearch: () => void;
  onChangeGame: (gameKey: string) => void;
}

export interface PublicCardCopiesProps {
  source: PublicCardsSource;
  entry: PublicCard;
  showsPrices: boolean;
  onOpenCard: (scanId: string) => void;
  onShowAll: (cardName: string) => void;
}

export interface PublicCardCopyRowProps {
  entry: PublicCard;
  showsPrices: boolean;
  onOpen: (scanId: string) => void;
}

export interface PublicCardDetailOverlayProps {
  source: PublicCardsSource;
  scanId: string | null;
  cards: PublicCard[];
  games?: PublicCardGame[];
  onOpenCard: (scanId: string) => void;
  onClose: () => void;
  copies?: Pick<PublicCardCopiesProps, "showsPrices" | "onShowAll">;
}

export interface PublicCardTileActionProps {
  isAdded: boolean;
  label: string;
  accessibleLabel: string;
  onToggle: () => void;
}

export type PublicCardPictureKind = "reference" | "front" | "back";

export interface PublicCardPicturesProps {
  source: PublicCardsSource;
  detail: PublicCardDetail;
}

export interface PublicSelectionBarProps {
  icon: Icon;
  label: string;
  cards: PublicCard[];
  showsPrices: boolean;
  onOpen: () => void;
}

export interface PublicCardTileProps {
  entry: PublicCard;
  showsPrices: boolean;
  onOpen: (scanId: string) => void;
}

export interface PublicCardDetailViewProps {
  source: PublicCardsSource;
  scanId: string;
  games?: PublicCardGame[];
  preview?: PublicCard;
  isInOverlay?: boolean;
  copies?: Pick<PublicCardCopiesProps, "showsPrices" | "onShowAll" | "onOpenCard">;
}

export interface PublicCardDetailContentProps {
  source: PublicCardsSource;
  detail: PublicCardDetail;
  games: PublicCardGame[];
  isInOverlay: boolean;
  copies: PublicCardDetailViewProps["copies"];
}

export interface PoweredByMaultProps {
  className?: string;
}

export interface SharedCardViewProps {
  token: string;
  scanId: string;
}

export interface PublicCardBadgesProps {
  entry: PublicCard;
  className?: string;
  children?: ReactNode;
}

export interface PublicCardFilterPanelProps {
  info: PublicCardBrowseInfo;
  facets: PublicCardFacets | undefined;
  isLoading: boolean;
  gameKey: string | null;
  isHeadingHidden?: boolean;
  activeFilterCount: number;
  filters: PublicCardFilters;
  onFiltersChange: (filters: PublicCardFilters) => void;
  minPriceInput: string;
  maxPriceInput: string;
  onMinPriceInputChange: (value: string) => void;
  onMaxPriceInputChange: (value: string) => void;
  onClear: () => void;
}

export interface WatchCardBrowserProps {
  token: string;
  collectionGuid: string;
  collectionName: string;
  purpose: ShareLinkPurpose;
  requiresGuestContact: boolean;
  requiresGuestAccount: boolean;
  showsStats: boolean;
  session: SessionMonitorState;
}

export interface WatchLiveSidebarProps {
  session: SessionMonitorState;
}

export interface WatchLiveStatsProps {
  stats: ScanStats | null;
  cardCount: number;
}

export interface StorageCardBrowserProps {
  token: string;
  locationName: string;
  purpose: ShareLinkPurpose;
  requiresGuestContact: boolean;
  requiresGuestAccount: boolean;
}

export interface PublicAccountHeaderButtonProps {
  isIconOnly?: boolean;
}

export type GuestAccountKind = "tradeOffers" | "reservations";

export interface GuestAccountNoticeProps {
  kind: GuestAccountKind;
  isAccountRequired: boolean;
  onBeforeSignIn?: () => void;
}

export interface GuestKindBadgeProps {
  isFromAccount: boolean | null | undefined;
}

export interface WatchDisplayProps {
  token: string;
  collectionGuid: string;
  collectionName: string;
  browseShortUrl?: string | null;
  session: SessionMonitorState;
}

export interface WatchDisplayBrowseLinkProps {
  browseUrl: string;
}

export interface WatchDisplayCardProps {
  entry: PublicCard;
  showsPrices: boolean;
}

export interface GuestDetailsFormValues {
  guestName: string;
  guestContact: string;
}

export interface ShopLogoProps {
  logos: ShopLogos | undefined;
  className?: string;
  fallback?: ReactNode;
}

export interface ShopPhotoProps {
  src: string | null | undefined;
  className?: string;
  fallback?: ReactNode;
}
