import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type {
  ConditionScale,
  BinCondition,
  CardFilters,
  CardTag,
  FieldMeta,
  Collection,
  CollectionCsvParseResult,
  GroupedScannedCard,
  InlineUnmatchedCard,
  ScanTimelineGrouping,
  UnmatchedCard,
} from "@magic-vault/shared";
import type { COLLECTION_EMPTY_MODES } from "@/lib/constants/collections";
import type { CardUpdateBody } from "@/lib/interfaces/cards";
import type { PriceFormatter } from "@/lib/interfaces/pricing";
import type { StatsBreakdown } from "@/lib/interfaces/stats";
import type { IconName } from "@/lib/interfaces/ui";

export interface CollectionCardTileProps {
  item: GroupedScannedCard;
  width: number;
  pricing: PriceFormatter;
  hasPricing?: boolean;
  onOpen: (scanId: string) => void;
  onPrefetch: (scanId: string) => void;
  onShowActions: (item: GroupedScannedCard) => void;
  showsListingState?: boolean;
  showsRouteReasons?: boolean;
  showsPriceChangeSinceScan?: boolean;
  showsFinishPrompts?: boolean;
  showsTokenBackPrompts?: boolean;
  isSelecting?: boolean;
  isSelected?: boolean;
  onToggleSelected?: (item: GroupedScannedCard) => void;
}

export interface CollectionCardListRowProps
  extends Omit<CollectionCardTileProps, "width" | "showsListingState" | "showsRouteReasons" | "showsPriceChangeSinceScan"> {
  sellPrice?: number | null;
}

export interface CollectionUnmatchedTileProps {
  entry: InlineUnmatchedCard;
  width: number;
  onOpen: (scanId: string) => void;
  onLongPress?: (entry: InlineUnmatchedCard) => void;
  isSelecting?: boolean;
  isSelected?: boolean;
  onToggleSelected?: (scanId: string) => void;
}

export interface UnmatchedScanActionsSheetProps {
  scan: UnmatchedCard | null;
  collectionGuid: string;
  onClose: () => void;
  onRetry?: (scanId: string) => void;
  onSelect?: (scanId: string) => void;
}

export interface CollectionMoreUnmatchedTileProps {
  hiddenCount: number;
  width: number;
  onOpen: () => void;
}

export interface ScanImageResponse {
  capturedImageUrl: string | null;
  capturedBackImageUrl?: string | null;
}


export interface CardToolbarProps {
  search: string;
  onSearchChange: (search: string) => void;
  searchPlaceholder: string;
  searchAccessibilityLabel: string;
  activeSortAndFilterCount: number;
  onOpenViewOptions: () => void;
}

export interface CardSortOption {
  key: string;
  label: string;
  selected: boolean;
  sortKeyOnPress: string;
}

export type CardViewMode = "grid" | "list";

export interface CardViewOptionsSheetProps {
  visible: boolean;
  viewMode?: CardViewMode;
  onViewModeChange?: (mode: CardViewMode) => void;
  grouped?: boolean;
  onGroupedChange?: (grouped: boolean) => void;
  scanTimeline?: CollectionScanTimeline;
  onScanTimelineChange?: (scanTimeline: CollectionScanTimeline) => void;
  title?: string;
  children?: ReactNode;
  sortOptions?: CardSortOption[];
  thenSortOptions?: CardSortOption[];
  onSortChange?: (sort: string) => void;
  onReset?: () => void;
  filters: CardFilters;
  filterableFields?: FieldMeta[];
  showsAdvancedFilters?: boolean;
  breakdown: StatsBreakdown | null;
  binCount?: number;
  openBuyGuid?: string | null;
  cardSize?: CardSize;
  onCardSizeChange?: (cardSize: CardSize) => void;
  onChange: (filters: CardFilters) => void;
  onClose: () => void;
}

export interface CardPropertyFiltersSectionProps {
  conditions: BinCondition[];
  filterableFields: FieldMeta[];
  onAdd: () => void;
  onEdit: (condition: BinCondition) => void;
}

export interface CardPropertyFilterEdit {
  condition: BinCondition;
  isNew: boolean;
}

export type CardSize = "small" | "medium" | "large";

export interface CardActionsSheetProps {
  entry: GroupedScannedCard | null;
  collectionGuid: string;
  foilOptions: string[];
  onSelect?: (entry: GroupedScannedCard) => void;
  onClose: () => void;
}

export interface MoveCardsToCollectionOptions {
  sourceCollectionGuid: string;
  onMoved?: () => void;
}

export interface MoveCardsToCollectionVariables {
  scanIds: string[];
  targetCollectionGuid: string;
}

export interface CardQuickFiltersProps {
  filters: CardFilters;
  onChange: (filters: CardFilters) => void;
  activeFilterCount: number;
  onClear: () => void;
  breakdown?: StatsBreakdown | null;
  offersNeedsReview?: boolean;
  leadingChips?: ReactNode;
}

export type CardQuickFilterPicker = "sets" | "rarities";

export interface CardListFiguresProps {
  figures: (string | null)[];
  privateLabel?: string | null;
  accessibilityHint?: string;
  onPress?: () => void;
  trailing?: ReactNode;
}

export interface FilterChipProps {
  label: string;
  accessibilityLabel?: string;
  selected: boolean;
  selectionRole?: "checkbox" | "radio" | "button";
  swatch?: string;
  tone?: "info" | "warning";
  icon?: IconName;
  onPress: () => void;
}

export interface ScanTarget {
  collection: Collection | null;
  collections: Collection[];
  collectionsQuery: UseQueryResult<Collection[]>;
  setScanTargetGuid: (collectionGuid: string) => void;
}

export type CollectionScanTimeline = "off" | ScanTimelineGrouping;

export interface CollectionCardsQueryInput {
  search: string;
  sort: string | null;
  filters: CardFilters;
  grouped: boolean;
  scanTimeline: CollectionScanTimeline;
  conditionScale?: ConditionScale;
}

export type ScanTimelineListRow =
  | { kind: "header"; key: string; bucketKey: string; cardCount: number }
  | { kind: "cards"; key: string; cards: GroupedScannedCard[] };

export type CollectionEmptyMode = (typeof COLLECTION_EMPTY_MODES)[number];

export interface CollectionActionTarget {
  guid: string;
  name: string;
}

export interface CollectionActionsOptions {
  includesScanInto?: boolean;
  shareLinkCountGuid?: string | null;
  sessionCollectionGuid?: string | null;
  onDeleted?: () => void;
}

export interface CardActionsUpdate {
  scanIds: string[];
  body: CardUpdateBody;
  undoBody?: CardUpdateBody;
  changeMessage?: string;
  isUndo?: boolean;
}

export interface CardActionsTagToggle {
  scanIds: string[];
  tag: CardTag;
  enabled: boolean;
}

export interface CardActionsLocationMove {
  scanIds: string[];
  locationGuid: string;
  previousLocationGuid: string | null;
  canUndo: boolean;
}

export interface CollectionCsvImportFile {
  fileName: string;
  parsed: CollectionCsvParseResult;
}

export interface MatchLanguagesFieldProps {
  languages: readonly string[];
  value: string[];
  onChange: (languages: string[]) => void;
}

export interface MatchLanguagesSheetProps {
  visible: boolean;
  title: string;
  description: string;
  everyLanguageValue?: string;
  languages: readonly string[];
  selected: string[];
  onToggle: (language: string) => void;
  onClose: () => void;
}

export interface CardPriceRangeFieldsProps {
  minPrice: number | null;
  maxPrice: number | null;
  onChange: (range: { minPrice: number | null; maxPrice: number | null }) => void;
}

export interface CollectionDetailProps {
  guid: string;
  listingReadiness?: string;
  availableWidth?: number;
  onBack?: () => void;
  onDeleted: () => void;
}
