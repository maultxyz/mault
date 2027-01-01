import type { RuleFieldScope } from "@/lib/interfaces/bins";
import type {
  BinCondition,
  ScanRouteReason,
  WrappedSlide,
  WrappedStorySlide,
} from "@magic-vault/shared";
import type { useCardActions } from "@/features/cards/api/use-card-actions";
import type {
  FetchQueryOptions,
  QueryKey,
  UseQueryOptions,
} from "@tanstack/react-query";
import type { HotkeyId } from "@/lib/interfaces/hotkeys";
import type { CARD_DETAIL_STATUS_TONE_CLASSES, CARD_DETAIL_VIEW_MODES } from "@/lib/constants/cards";
import type {
  CardCondition,
  CardConditionFields,
  CardmarketCondition,
  CardFinish,
  CatalogGame,
  CardMarketplaceListings,
  CardSortDirection,
  CardTag,
  CardScanOrigin,
  CardFilters,
  CardStorageLocation,
  CardSetOption,
  Collection,
  CollectionCardsQuery,
  CollectionCsvImportRow,
  CollectionCsvMatchedRow,
  CollectionCsvParseResult,
  DeckLinkImport,
  DeckLinkSource,
  ExportAdapter,
  FieldMeta,
  GroupedScannedCard,
  Marketplace,
  MarketplaceKey,
  OcrOverlayRegion,
  OcrRegion,
  PlayingCard,
  PlayingCardImage,
  PlayingCardWithDistance,
  PriceSource,
  ReviewAutoCheckOutcome,
  ReviewGridAttributes,
  ReviewGridCard,
  ScannedCard,
  ScanTimelineBlock,
  ScanTimelineGrouping,
  UnmatchedExportCard,
  PrintingMarkRegion,
  MatchedScanDiagnostics,
  TokenBack,
} from "@magic-vault/shared";
import type { DOMAttributes, KeyboardEvent, MouseEvent, ReactNode, Ref, RefObject, PointerEvent } from "react";
import type { TFunction } from "i18next";
import type { ScanStats } from "@/lib/interfaces/scanner";

export interface CardSearchPickerProps {
  collectionGuid: string | undefined;
  initialQuery?: string;
  disabled?: boolean;
  onSelect: (card: PlayingCard) => void;
  onTopResultChange?: (card: PlayingCard | null) => void;
}

export interface CardTileCaptionProps {
  card: Pick<PlayingCard, "name" | "rarity" | "set" | "setName" | "collectorNumber" | "lang">;
  language?: string | null;
  price?: number | null;
  priceAtScan?: number | null;
  foilPrice?: number | null;
  nameAddon?: ReactNode;
  metaAddon?: ReactNode;
  isRarityDecorative?: boolean;
  stacksPrices?: boolean;
  className?: string;
}

export interface FinishChoicePromptProps {
  finishOptions: string[];
  onChoose: (foilType: string) => void;
}

export interface OtherSidePickerProps {
  sides: TokenBack[];
  selectedSide: string | null;
  disabled?: boolean;
  isStrip?: boolean;
  onChoose: (side: string) => void;
  onChooseNone?: () => void;
}

export interface OtherSideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sides: TokenBack[];
  selectedSide: string | null;
  onChange: (side: string | null) => void;
}

export interface OtherSideFieldProps {
  id?: string;
  card: Pick<PlayingCard, "tokenBacks"> | null | undefined;
  selectedSide: string | null;
  disabled?: boolean;
  className?: string;
  onChange: (side: string | null) => void;
}

export interface TokenBackPromptProps {
  tokenBacks: TokenBack[];
  selectedSide: string | null;
  needsChoice: boolean;
  onChoose: (tokenBack: string) => void;
  onChooseNone: () => void;
}

export interface FoilFinishBadgeProps {
  foilType?: string | null;
  className?: string;
}

export interface CardSearchResultTileProps {
  card: PlayingCard | PlayingCardWithDistance;
  condition?: CardCondition;
  disabled?: boolean;
  isSelected?: boolean;
  selectedLabel?: string;
  isCompact?: boolean;
  className?: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

export interface CardSearchSetSelectProps {
  sets: CardSetOption[];
  totalCount: number;
  value: string;
  onChange: (setCode: string) => void;
}

export interface CardSearchLanguageSelectProps {
  value: string;
  onChange: (language: string) => void;
  includeAllLanguages?: boolean;
}

export interface CardSortOptionProps {
  label: string;
  directionLabel?: string;
  direction?: CardSortDirection | null;
  active: boolean;
  onSelect: () => void;
  ref?: Ref<HTMLButtonElement>;
}

export interface CardSortOptionsProps {
  sortKey: string | null;
  onSortChange: (key: string | null) => void;
  sortableFields: FieldMeta[];
  defaultSortLabel?: string;
  showsThenSort?: boolean;
}

export interface CardDetailsListProps {
  card: PlayingCard;
  showsName?: boolean;
}

export interface CardScanOriginListProps {
  origin: CardScanOrigin;
}

export interface DetailSectionProps {
  title: string;
  children: ReactNode;
  className?: string;
  headingLevel?: "h2" | "h3";
}

export interface CardPurchaseLinksProps {
  card: PlayingCard;
}

export type CardDetailTitleTag = "h1" | "h2" | "p";

export interface CardDetailTopBarTitleProps {
  card: PlayingCard;
  name: string;
  price: number | null | undefined;
}

export interface CardDetailTitleProps {
  name: string;
  price?: number | null;
  typeLine?: string | null;
  printing?: ReactNode;
  titleTag?: CardDetailTitleTag;
  badges?: ReactNode;
  trailing?: ReactNode;
}

export interface CardAttributeBadgeOption {
  value: string;
  label: string;
}

export interface CardAttributeBadgeMenuProps {
  label: string;
  value: string;
  options: CardAttributeBadgeOption[];
  onChange: (value: string) => void;
  icon?: ReactNode;
  className?: string;
}

export interface CardAttributeChipProps {
  label: string;
  accessibleName?: string;
  icon?: ReactNode;
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
}

export interface CardPrintingsSectionProps {
  card: PlayingCard;
  game: CatalogGame;
  purpose: CardPrintingsPurpose;
  listedCardId?: string;
  condition?: CardCondition;
  onSelectPrinting: (printing: PlayingCard) => void;
}

export type CardPrintingsPurpose = "changeCopy" | "browse";

export interface CardPrintingFinishPrice {
  key: string;
  label: string;
  price: number | null;
}

export interface CardPrintingSetGroup {
  setCode: string;
  setName: string;
  printings: PlayingCard[];
}

export interface CardPrintingRowProps {
  printing: PlayingCard;
  isCurrent: boolean;
  purpose: CardPrintingsPurpose;
  finishPrices: CardPrintingFinishPrice[];
  onSelect: () => void;
}

export type CardDetailStatusTone = keyof typeof CARD_DETAIL_STATUS_TONE_CLASSES;

export interface CardDetailStatus {
  key: string;
  icon: ReactNode;
  label: string;
  tone: CardDetailStatusTone;
}

export interface CardDetailStatusLineProps {
  statuses: CardDetailStatus[];
}

export interface CardDetailMobileHeaderLocation {
  icon: ReactNode;
  label: string;
}

export interface CardDetailMobileHeaderProps {
  card?: PlayingCard;
  name: string;
  typeLine?: string | null;
  price?: number | null;
  showsPrice: boolean;
  location?: CardDetailMobileHeaderLocation | null;
  statuses: CardDetailStatus[];
  showsThumbnail: boolean;
  onOpenImage?: () => void;
  trailing?: ReactNode;
}

export interface CardDetailPrintingProps {
  card: Pick<PlayingCard, "set" | "setName" | "rarity" | "collectorNumber">;
}

export interface CardDetailArtProps {
  card: PlayingCard | undefined;
  widthClass: string;
  caption?: string;
  children?: ReactNode;
  footer?: ReactNode;
  onEnlarge?: () => void;
}

export interface CardRulesSectionProps {
  card: PlayingCard;
  showsName?: boolean;
}

export interface CardPricesSectionProps {
  card: PlayingCard;
  gameKey?: string | null;
  lang?: string | null;
  isFoil?: boolean;
  foilType?: string | null;
  stamp?: string | null;
  condition?: CardCondition | null;
  leading?: ReactNode;
  afterPriceDetails?: ReactNode;
  children?: ReactNode;
}

export interface CardDetailBodySkeletonProps {
  imageCount: number;
}

export interface CardPriceDetailsProps {
  card: PlayingCard;
  isFoil?: boolean;
  foilType?: string | null;
  stamp?: string | null;
  condition?: CardCondition | null;
  className?: string;
}

export interface CardSearchOptions {
  keepResultsWhileRefreshing?: boolean;
}

export interface CardSearchState {
  results: PlayingCard[];
  sets: CardSetOption[];
  totalCount: number;
  loading: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMore: () => void;
}

export interface ScanImageDownloadRequest {
  loadImage: () => Promise<Blob>;
  fileName: string;
}

export type DownloadScanImageButtonProps = ScanImageDownloadRequest;

export type CardImageViewerView = "scan" | "reference";

export interface CardImageViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  view: CardImageViewerView;
  onViewChange: (view: CardImageViewerView) => void;
  capturedImageUrl: string | null;
  referenceImageUrl: string | null;
  referenceAlt: string;
  download?: ScanImageDownloadRequest;
  showOcrRegions: boolean;
  onShowOcrRegionsChange?: (show: boolean) => void;
  ocrRegions?: OcrOverlayRegion[];
  printingMarks?: PrintingMarkRegion[];
  capturedSideFlip?: CardImageViewerFlip;
  referenceBackImageUrl?: string | null;
}

export interface CardImageViewerFlip {
  label: string;
  isFlipped: boolean;
  onFlip: () => void;
}

export interface PriceTableRow {
  label: string;
  values: (number | null)[];
}

export interface PriceTableProps {
  heading: string;
  columns: string[];
  rows: PriceTableRow[];
  highlightColumn: number;
  format: (value: number) => string;
  missingValueLabel?: string;
}

export interface PriceHeadlineProps {
  label: string;
  note?: string;
  price: number | null;
  foilPrice: number | null;
  priceAtScan?: number | null;
  foilPriceAtScan?: number | null;
  isFoil: boolean;
  format: (value: number) => string;
}

export interface PriceSourceSection {
  source: PriceSource;
  headline: Omit<PriceHeadlineProps, "isFoil">;
  table: PriceTableProps;
  extraTables?: PriceTableProps[];
}

export type CardViewMode = "grid" | "list";

export type CardScanTimeline = "off" | ScanTimelineGrouping;

export type CardGridDensity = "compact" | "comfortable" | "large";

export interface AddCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collectionGuid?: string;
  locationGuid?: string;
  addsToIntakeLot?: boolean;
  initialQuery?: string;
}

export interface ExternalCardDropData {
  uriList: string;
  html: string;
  plainText: string;
}

export interface ExternalCardReference {
  scryfallId?: string;
  setCode?: string;
  collectorNumber?: string;
  name?: string;
}

export interface ExternalCardSourceHost {
  hostname: string;
  pathPrefix?: string;
}

export interface UseExternalCardDropOptions {
  collectionGuid: string | undefined;
  isEnabled: boolean;
  onNeedsPrintingChoice: (cardName: string) => void;
  onDeckLinkDrop: (deckLink: string) => void;
}

export interface ExternalCardDropContext
  extends Pick<
    UseExternalCardDropOptions,
    "collectionGuid" | "onNeedsPrintingChoice" | "onDeckLinkDrop"
  > {
  addCard: (input: AddManualCardInput) => Promise<boolean>;
  t: TFunction<"cards">;
}

export interface ExternalCardDropOverlayProps {
  collectionName: string;
}

export interface AddManualCardInput {
  collectionGuid: string;
  card: PlayingCard;
  locationGuid?: string;
  addsToIntakeLot?: boolean;
}

export type PendingScanCardStatus = "saving" | "saved";

export interface PendingScanCard {
  scanId: string;
  collectionGuid: string;
  card: PlayingCardWithDistance;
  finish?: CardFinish;
  condition?: CardCondition;
  status: PendingScanCardStatus;
  savedAt?: number;
}

export interface PendingScanCardItemProps {
  card: PlayingCardWithDistance;
  finish?: CardFinish;
  condition?: CardCondition;
}

export interface AddCardButtonGroupProps {
  onAddCard: () => void;
  onQuickAdd?: () => void;
  isAddCardDisabled?: boolean;
  className?: string;
}

export interface CardToolbarProps extends CardFilterSidebarToggleProps {
  leading?: ReactNode;
  onShareLink?: () => void;
  onAddCard?: () => void;
  onQuickAdd?: () => void;
  onImportScans?: () => void;
  onImportCsv?: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  isLoadingCards?: boolean;
  sortKey: string | null;
  onSortChange: (key: string | null) => void;
  sortableFields: FieldMeta[];
  filterableFields?: FieldMeta[];
  showsAdvancedFilters?: boolean;
  onExport?: () => void;
  onStartReview?: () => void;
  needsReviewCount?: number;
  onShowUnmatched?: () => void;
  unmatchedCount?: number;
  collectionName?: string;
  onClearAll?: () => void;
  hasCards: boolean;
  cardCount: number;
  activeFilters: CardFilters;
  onFiltersChange: (filters: CardFilters) => void;
  activeFilterCount: number;
  watchers?: { userId: string; displayName: string }[];
  allSelected?: boolean;
  onToggleSelectAll?: () => void;
  availableRarities?: ScanStats["rarities"];
  availableColors?: ScanStats["colors"];
  availableFoilTypes?: { key: string; label: string }[];
  filterFacets?: CardFilterFacets;
  binCount?: number;
  openBuyGuid?: string | null;
  viewMode: CardViewMode;
  onViewModeChange: (mode: CardViewMode) => void;
  density?: CardGridDensity;
  onDensityChange?: (density: CardGridDensity) => void;
  groupDuplicates: boolean;
  onGroupDuplicatesChange: (grouped: boolean) => void;
  scanTimeline?: CardScanTimeline;
  onScanTimelineChange?: (scanTimeline: CardScanTimeline) => void;
}

export interface StorageDeleteWarningProps {
  storedCount: number;
  total: number;
  location?: CardStorageLocation;
  className?: string;
}

export type RunCardExport = (
  adapter: ExportAdapter,
  listedOn?: MarketplaceKey | null,
  scanIds?: string[],
) => Promise<void>;

export interface CardExportMenuItemsProps {
  adapters: ExportAdapter[];
  offersPhotoZip: boolean;
  isPhotoZipLocked: boolean;
  onExportCsv: (adapter: ExportAdapter) => void;
  onExportPhotos: () => void;
}

export interface CardExportMenuProps {
  adapters: ExportAdapter[];
  cardCount: number;
  exportName: string;
  sourceCollectionGuids: string[];
  loadScanIds: () => Promise<string[]>;
  isExporting: boolean;
  label: string;
  exportingLabel: string;
  buttonVariant?: "default" | "ghost";
  buttonClassName?: string;
  side?: "top" | "bottom";
  onExportCsv: RunCardExport;
  onPhotoZipStarted?: () => void;
  nestedDialogs?: boolean;
}

export interface ExportByRulesFormProps {
  scope: RuleFieldScope;
  cardCount: number;
  sourceCollectionGuids: string[];
  loadScanIds: () => Promise<string[]>;
  adapters: ExportAdapter[];
  offersPhotoZip: boolean;
  isPhotoZipLocked: boolean;
  onExportCsv: (adapter: ExportAdapter, scanIds: string[]) => void;
  onExportPhotos: (scanIds: string[]) => void;
  onClose: () => void;
}

export interface ExportByRulesDialogProps extends Omit<ExportByRulesFormProps, "onClose"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface ExportListingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  marketplaces: Marketplace[];
  suggestedMarketplace: MarketplaceKey | null;
  cardCount: number;
  onExport: (listedOn: MarketplaceKey | null) => void;
  drawerOnMobile?: boolean;
}

export interface ExportListingPrompt {
  startExport: (adapter: ExportAdapter, scanIds?: string[]) => void;
  dialog: ExportListingDialogProps;
}

export interface UnmatchedExportCardsRequest {
  cards: UnmatchedExportCard[];
  source: PriceSource;
  exportName: string;
}

export interface PendingUnmatchedExportCards extends UnmatchedExportCardsRequest {
  isOpen: boolean;
  resolve: () => void;
}

export interface ExportedCardsDialogProps {
  open: boolean;
  count: number;
  isMoving: boolean;
  onOpenChange: (open: boolean) => void;
  onMove: (locationGuid: string) => Promise<boolean>;
  onDelete: () => void;
}

export interface StorageLocationBadgeProps {
  location: CardStorageLocation;
  className?: string;
}

export interface ReviewStatusIconProps {
  hasAlternatives?: boolean;
  lowConfidenceMatch?: boolean;
  wasCorrected?: boolean;
  isReviewed?: boolean;
  className?: string;
}

export interface ScannedCardItemProps {
  card: PlayingCardWithDistance;
  scannedAt?: number;

  onOpen: () => void;
  binNumber?: number;
  isSelected?: boolean;
  onToggleSelect?: (options: SelectToggleOptions) => void;
  hasAlternatives?: boolean;
  lowConfidenceMatch?: boolean;
  wasCorrected?: boolean;
  isReviewed?: boolean;
  isFoil?: boolean;
  foilType?: string;
  stamp?: string | null;
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  language?: string | null;
  marketplaceListings?: CardMarketplaceListings;
  isReadyToList?: boolean;
  quantity?: number;
  showBinLocation?: boolean;
  storageLocation?: CardStorageLocation;
  scanIds?: readonly string[];
  routeReason?: ScanRouteReason;
}

export interface ScannedCardTableRow {
  scanId: string;
  scanIds: string[];
  card: PlayingCardWithDistance;
  binNumber?: number;
  quantity: number;
  isFoil?: boolean;
  foilType?: string;
  stamp?: string;
  condition?: CardCondition;
  marketplaceListings?: CardMarketplaceListings;
  isReadyToList?: boolean;
  hasAlternatives?: boolean;
  lowConfidenceMatch?: boolean;
  wasCorrected?: boolean;
  isReviewed?: boolean;
  storageLocation?: CardStorageLocation;
  isSelected?: boolean;
}

export interface ScannedCardTableProps {
  rows: ScannedCardTableRow[];
  showQuantity?: boolean;
  showBinLocation?: boolean;
  stickyHeaderTop?: string;
  onOpen?: (row: ScannedCardTableRow) => void;
  onToggleSelect?: (
    row: ScannedCardTableRow,
    options: SelectToggleOptions,
  ) => void;
  onTogglePageSelect?: () => void;
}

export interface CardGridProps {
  toolbarLeading?: ReactNode;
  offersFilterSidebar?: boolean;
}

export interface SelectionActionBarProps {
  selectedCount: number;
  selectionLabel?: string;
  onClear: () => void;
  onSelectAll?: () => void;
  selectAllLabel?: string;
  isSelectingAll?: boolean;
  children: ReactNode;
  className?: string;
}

export interface ScanSelectionOptions<Item> {
  pageItems: Item[];
  keyOf: (item: Item) => string;
  scanIdsOf: (item: Item) => string[];
}

export interface SelectToggleOptions {
  shiftKey: boolean;
}

export interface CardTechnicalDetailsProps {
  scanId: string;
  card: PlayingCardWithDistance;
  lowConfidenceMatch?: boolean;
  wasCorrected?: boolean;
  isReviewed?: boolean;
}

export interface ScanDiagnosticsProps {
  diagnostics: MatchedScanDiagnostics;
}

export interface TechnicalDetailRowProps {
  label: string;
  children: ReactNode;
}

export interface CardContextMenuProps {
  entry: GroupedScannedCard;
  isSelected: boolean;
  onOpen: () => void;
  onToggleSelect: () => void;
  children: ReactNode;
}

export interface CardContextMenuItemsProps {
  entry: GroupedScannedCard;
  isSelected: boolean;
  onOpen: () => void;
  onToggleSelect: () => void;
  onRequestMove: () => void;
  onRequestRemove: () => void;
}

export interface CardHoverActionsLayerProps {
  entry: GroupedScannedCard;
  anchorRef: RefObject<HTMLDivElement | null>;
  isHovered: boolean;
  openMenuCount: number;
  onMenuOpenChange: (open: boolean) => void;
  onPointerEnter: (event: PointerEvent) => void;
  onPointerLeave: () => void;
  onRequestMove: () => void;
  onRequestRemove: () => void;
}

export interface CardActionDialogsProps {
  entry: GroupedScannedCard;
  isConfirmRemoveOpen: boolean;
  onConfirmRemoveOpenChange: (open: boolean) => void;
  isMoveToLocationOpen: boolean;
  onMoveToLocationOpenChange: (open: boolean) => void;
}

export interface CardListLoadErrorProps {
  message: string;
  hasQuery: boolean;
  onClearQuery: () => void;
  onRetry: () => void;
}

export interface ClearCardQueryButtonProps {
  searchQuery: string;
  activeFilterCount: number;
  onClear: () => void;
  className?: string;
}

export interface CollectionExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collection: Collection;
}

export interface SessionSummaryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collectionGuid: string | undefined;
  sessionScanCount: number;
  collectionName: string;
  onExported: (scanIds: string[]) => void;
  gridFilters: CardFilters;
  gridFilterCount: number;
}

export interface WrappedSlideContentProps {
  slide: WrappedStorySlide;
  active: boolean;
  collectionName: string;
}

export interface WrappedStoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slides: WrappedSlide[];
  collectionName: string;
  outroTitle: string;
  outro: ReactNode;
  children?: ReactNode;
}

export interface CardFiltersSearchParamsState {
  filters: CardFilters;
  setFilters: (filters: CardFilters) => void;
  updateFilters: (update: (previous: CardFilters) => CardFilters) => void;
}

export interface CardFiltersContextValue {
  filters: CardFilters;
  setFilters: (filters: CardFilters) => void;
  toggleRarity: (rarity: string) => void;
  toggleColor: (color: string) => void;
  toggleSet: (setCode: string) => void;
}

export interface OcrRegionOverlayProps {
  showLabels?: boolean;
  regions?: OcrOverlayRegion[];
  printingMarks?: PrintingMarkRegion[];
}

export interface OcrRegionCropsProps {
  src: string;
  className?: string;
  regions?: OcrOverlayRegion[];
  printingMarks?: PrintingMarkRegion[];
}

export interface RegionCropProps {
  src: string;
  label: string;
  region: Pick<OcrRegion, "x" | "y" | "width" | "height">;
}

export interface CardDetailActions {
  correctCard: (scanId: string, card: PlayingCard) => void;
  confirmCard: (scanId: string) => void;
  markCardReviewed: (scanId: string) => void;
  setCardFoilType: (scanId: string, foilType: string | null) => void;
  setCardStamp: (scanId: string, stamp: string | null) => void;
  setCardCondition: (
    scanId: string,
    condition: CardCondition,
    cardmarketCondition?: CardmarketCondition | null,
  ) => void;
  setCardLanguage: (scanId: string, language: string) => void;
  setCardTags: (scanId: string, tags: CardTag[], enabled: boolean) => void;
}

export interface ScanDraftOptions {
  scanId?: string;
  savedFoilType: string | null;
  savedStamp: string | null;
  savedCondition: CardCondition;
  savedCardmarketCondition: CardmarketCondition | null;
  savedLanguage: string;
  savedAcquisitionCost: number | null;
  setCardFoilType: CardDetailActions["setCardFoilType"];
  setCardStamp: CardDetailActions["setCardStamp"];
  setCardCondition: CardDetailActions["setCardCondition"];
  setCardLanguage: CardDetailActions["setCardLanguage"];
  setCardAcquisitionCost: (scanId: string, cost: number | null) => void;
}

export interface LanguagePrintingCheckOptions {
  collectionGuid: string | undefined;
  scanId: string | undefined;
  onLanguageAvailable: (language: string) => void;
}

export interface UnavailableLanguageChoice {
  scanId: string;
  language: string;
}

export interface CardDetailScope {
  collection: Collection | null;
  actions?: CardDetailActions;
}

export interface MarketplaceListedBadgeProps {
  marketplaceName: string;
  listedAt: string;
  isCompact?: boolean;
  className?: string;
}

export interface ReadyToListBadgeProps {
  isCompact?: boolean;
  className?: string;
}

export interface MarketplaceListedBadgesProps {
  listings: CardMarketplaceListings | undefined;
  isReadyToList?: boolean;
  isCompact?: boolean;
  className?: string;
}

export interface CardTagsMenuProps {
  scanId: string;
  marketplaceListings?: CardMarketplaceListings;
  isReadyToList?: boolean;
  isReviewed?: boolean;
  isAutoReviewed?: boolean;
  wasCorrected?: boolean;
  showsAsChip: boolean;
}

export interface CardDetailPanelProps {
  scanId?: string;
  onClose: () => void;
  onRemove?: () => void;
  currentCard?: PlayingCardWithDistance;
  alternativeMatches?: PlayingCardWithDistance[];
  alternativeMatchCount?: number;
  lowConfidenceMatch?: boolean;
  wasCorrected?: boolean;
  isReviewed?: boolean;
  isAutoReviewed?: boolean;
  marketplaceListings?: CardMarketplaceListings;
  isReadyToList?: boolean;
  isFoil?: boolean;
  foilType?: string;
  stamp?: string;
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  language?: string;
  binNumber?: number;
  isBinEmptied?: boolean;
  routeReason?: ScanRouteReason;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  currentIndex?: number;
  total?: number;
  copyIndex?: number;
  copyCount?: number;
  storageLocation?: CardStorageLocation;
  reviewMode?: boolean;
  onReviewComplete?: () => void;
  onShowReviewGrid?: () => void;
  onReviewed?: (scanId: string) => void;
  extraActions?: CardDetailAction[];
  onRemoveShortcut?: () => void;
  startsWithOcrRegionsHidden?: boolean;
}

export type ReviewLayout = "grid" | "single";

export type PhoneReviewLayout = "swipe" | "grid";

export type ReviewSwipeDirection = "approve" | "fix";

export interface ReviewSwipeExit {
  scanId: string;
  direction: ReviewSwipeDirection;
}

export interface ReviewSwipeCardProps {
  card: ReviewGridCard;
  attributes: ReviewGridAttributes;
  autoCheckOutcome?: ReviewAutoCheckOutcome;
  isAutoChecking: boolean;
  isTop: boolean;
  exitDirection: ReviewSwipeDirection | null;
  onSwipe: (direction: ReviewSwipeDirection) => void;
}

export interface ReviewSwipeDeckProps {
  cards: ReviewGridCard[];
  attributesOf: (card: ReviewGridCard) => ReviewGridAttributes;
  autoCheckOutcomes: ReadonlyMap<string, ReviewAutoCheckOutcome>;
  checkingScanIds: ReadonlySet<string>;
  onApprove: (card: ReviewGridCard) => void;
  onFix: (card: ReviewGridCard) => void;
}

export interface ReviewSwipeOptions {
  isEnabled: boolean;
  exitDirection: ReviewSwipeDirection | null;
  onSwipe: (direction: ReviewSwipeDirection) => void;
}

export interface ReviewSwipeState {
  surfaceRef: RefObject<HTMLDivElement | null>;
  surfaceHandlers: CardSwipeSurfaceHandlers & Pick<DOMAttributes<HTMLElement>, "onDragStart">;
}

export interface ReviewFixDialogProps {
  card: ReviewGridCard | null;
  attributes: ReviewGridAttributes | null;
  onAttributesChange: (card: ReviewGridCard, attributes: ReviewGridAttributes) => void;
  onApprove: (card: ReviewGridCard) => void;
  onSelect: (card: ReviewGridCard, correctedCard: PlayingCard) => void;
  onClose: () => void;
}

export interface ReviewGridProps {
  cards: ReviewGridCard[];
  total: number;
  isLoading: boolean;
  isError: boolean;
  onRetry?: () => void;
  onOpenOneByOne: (card: ReviewGridCard) => void;
  onClose: () => void;
  onCorrect?: (card: ReviewGridCard, correctedCard: PlayingCard) => void;
  loadReviewCardPage?: (page: number) => Promise<ReviewGridCard[]>;
}

export interface ReviewAutoCheckClientInputsRequest {
  collectionGuid: string;
  scanIds: string[];
  gameKey: string | undefined;
  sendsEmbeddings: boolean;
  sendsOcrReadouts: boolean;
}

export interface ReviewAutoCheckOptions {
  cards: ReviewGridCard[];
  hiddenScanIds: ReadonlySet<string>;
  remainingTotal: number;
  loadReviewCardPage?: (page: number) => Promise<ReviewGridCard[]>;
  onConfirmed: (scanIds: string[]) => void;
}

export interface ReviewGridTileProps {
  card: ReviewGridCard;
  attributes: ReviewGridAttributes;
  onAttributesChange: (attributes: ReviewGridAttributes) => void;
  onAccept: () => void;
  onCorrect: () => void;
  autoCheckOutcome?: ReviewAutoCheckOutcome;
  isAutoChecking?: boolean;
  followsAutoCheck?: boolean;
}

export interface ReviewGridAttributeFieldsProps {
  card: ReviewGridCard;
  attributes: ReviewGridAttributes;
  onChange: (attributes: ReviewGridAttributes) => void;
}

export interface ReviewGridCorrectionDialogProps {
  card: ReviewGridCard | null;
  onSelect: (card: ReviewGridCard, correctedCard: PlayingCard) => void;
  onClose: () => void;
}

export interface CardFilterFacets {
  sets: { code: string; name: string; count: number }[];
  conditions: { key: string; count: number }[];
  cardmarketConditions?: { key: string; count: number }[];
  languages: { key: string; count: number }[];
  foilCount: number;
  nonFoilCount: number;
}

export interface CardPriceRangeFilterProps {
  minPrice: number | null;
  maxPrice: number | null;
  onChange: (range: { minPrice: number | null; maxPrice: number | null }) => void;
}

export interface CardFilterFieldsProps {
  activeFilters: CardFilters;
  onFiltersChange: (filters: CardFilters) => void;
  activeFilterCount: number;
  availableRarities: ScanStats["rarities"];
  availableColors: ScanStats["colors"];
  availableFoilTypes: { key: string; label: string }[];
  filterFacets?: CardFilterFacets;
  binCount?: number;
  unmatchedCount?: number;
  onShowUnmatched?: () => void;
  openBuyGuid?: string | null;
  filterableFields?: FieldMeta[];
  showsAdvancedFilters?: boolean;
}

export type CardFilterPanelProps = Omit<CardFilterFieldsProps, "activeFilterCount" | "showsAdvancedFilters">;

export type CardFilterPanelGroup = "card" | "copies" | "selling";

export interface CardFilterPanelItem {
  key: string;
  group: CardFilterPanelGroup;
  label: string;
  summary: string | null;
  clear: () => void;
  renderContent: () => ReactNode;
}

export interface CardFieldFacetFilterProps {
  field: FieldMeta;
  conditions: BinCondition[];
  onConditionsChange: (conditions: BinCondition[]) => void;
}

export interface CardRangeFilterProps {
  label: string;
  inputType: "number" | "date";
  min: string | null;
  max: string | null;
  onChange: (range: { min: string | null; max: string | null }) => void;
}

export interface CardTextFilterProps {
  label: string;
  value: string;
  onChange: (text: string) => void;
}

export interface AppliedCardFiltersProps extends CardFilterPanelProps {
  onClearAll?: () => void;
}

export interface CardResultsHeaderProps extends CardFilterPanelProps, CardSortSelectProps {
  scanTimeline?: CardScanTimeline;
}

export interface CardFilterSidebarProps extends CardFilterPanelProps {
  stickyTop: string;
  scrollAreaPaddingBottom?: string;
  className?: string;
  leadingFilters?: ReactNode;
}

export interface CardSortSelectProps {
  sortKey: string | null;
  onSortChange: (key: string | null) => void;
  sortableFields: FieldMeta[];
  defaultSortLabel?: string;
}

export interface CardFilterSidebarToggleButtonProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  activeFilterCount: number;
}

export interface CardFilterSidebarToggleProps {
  isFilterSidebarOpen?: boolean;
  onFilterSidebarOpenChange?: (isOpen: boolean) => void;
}

export interface CardThenSortSelectProps {
  sortKey: string | null;
  onSortChange: (key: string | null) => void;
  sortableFields: FieldMeta[];
}

export interface CardDisplayOptionsProps {
  viewMode?: CardViewMode;
  onViewModeChange?: (mode: CardViewMode) => void;
  density?: CardGridDensity;
  onDensityChange?: (density: CardGridDensity) => void;
  groupDuplicates?: boolean;
  onGroupDuplicatesChange?: (grouped: boolean) => void;
  scanTimeline?: CardScanTimeline;
  onScanTimelineChange?: (scanTimeline: CardScanTimeline) => void;
}

export interface CardViewOptionsDrawerProps
  extends CardSortOptionsProps, CardFilterFieldsProps, CardDisplayOptionsProps {
  triggerClassName?: string;
  leavesQueryToSidebar?: boolean;
}

export type GridNavigationKey =
  | "ArrowLeft"
  | "ArrowRight"
  | "ArrowUp"
  | "ArrowDown";

export interface CardResultKeyboardNavOptions {
  onSelect: (index: number, options: CardCorrectionOptions) => void;
  onCancel: () => void;
}

export interface CardCorrectionOptions {
  stay: boolean;
}

export interface CardCorrectionSearchProps {
  collectionGuid: string | undefined;
  gameKey?: string;
  defaultLanguage?: string;
  initialQuery?: string;
  inline?: boolean;
  capturedImage?: ReactNode;
  disabled?: boolean;
  onSelect: (card: PlayingCard, options: CardCorrectionOptions) => void;
  onCancel: () => void;
}

export interface DetailPrefetchStep {
  collectionGuid: string;
  card: PlayingCard;
  alternativeMatches?: PlayingCard[];
  nextScanId: string | null;
}

export type DetailPrefetchLoader = (
  scanId: string,
) => Promise<DetailPrefetchStep | null>;

export interface ReviewSession {
  index: number;
  size: number;
  previousScanId: string | null;
  resolveNext: (upcomingScanId: string | null | undefined) => string | null;
  forget: (scanId: string) => void;
}

export interface OpenScanOptions {
  inReviewMode?: boolean;
}

export interface CardGridLocationState {
  wasOpenedFromCardGrid?: boolean;
}

export interface CardQueryStateOptions {
  priceSortGameKey?: string | null;
  persistsSearchAndSortInUrl?: boolean;
  offersDuplicatesSort?: boolean;
  filterFieldDefinitions?: FieldMeta[];
}

export interface DebouncedSearchParamTextOptions {
  isPersistedInUrl?: boolean;
  paramNamesClearedOnChange?: readonly string[];
  debounceMs?: number;
}

export interface CardThumbnailProps {
  image: PlayingCardImage | null | undefined;
  previewName?: string;
  className?: string;
  loading?: "lazy" | "eager";
}

export interface MobileCardDrawerProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

export interface CardDetailAction {
  key: string;
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
  hotkeyId?: HotkeyId;
}

export interface CardDetailActionsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  actions: CardDetailAction[];
}

export interface ReviewQueueSession {
  id: number;
  collectionGuid: string;
  query: CollectionCardsQuery;
  currentScanId: string | null;
  reviewedScanIds: ReadonlySet<string>;
  removedScanIds: ReadonlySet<string>;
}

export interface ReviewQueueCards {
  cards: ScannedCard[];
  totalCards: number;
}

export interface ReviewQueuePanelProps {
  session: ReviewQueueSession;
}

export interface ReviewQueueEntry {
  scanId: string;
  card: PlayingCardWithDistance;
}

export interface ReviewQueueListProps {
  cards: ReviewQueueEntry[];
  totalCards: number;
  isPending: boolean;
  isError: boolean;
  onRetry?: () => void;
  currentScanId: string | null;
  reviewedScanIds: ReadonlySet<string>;
  removedScanIds: ReadonlySet<string>;
  onOpen: (scanId: string) => void;
  onExit: () => void;
}

export interface ReviewQueueRowProps {
  entry: ReviewQueueEntry;
  isCurrent: boolean;
  isReviewed: boolean;
  isRemoved: boolean;
  onOpen: () => void;
}

export interface ScanImageUrls {
  capturedImageUrl?: string;
  capturedBackImageUrl?: string;
}

export interface UseCardDetailMoveActionsOptions {
  scanId: string | undefined;
  collectionGuid: string | undefined;
  canEdit: boolean;
  onMovedToCollection: () => void;
}

export type CardDetailMoveTarget = "location" | "collection";

export type CardDetailAttributePicker =
  | "foil"
  | "stamp"
  | "condition"
  | "language";

export interface CardScanTimelineProps {
  blocks: ScanTimelineBlock<GroupedScannedCard>[];
  grouping: ScanTimelineGrouping;
  loadedCardCount: number;
  totalCardCount: number;
  hasMoreCards: boolean;
  isLoadingMoreCards: boolean;
  onLoadMoreCards: () => void;
  selectedScanIds: Set<string>;
  stickyHeaderTopOffset: number;
  onToggleBlockSelect?: (block: ScanTimelineBlock<GroupedScannedCard>) => void;
  renderBlockCards: (
    block: ScanTimelineBlock<GroupedScannedCard>,
  ) => ReactNode;
}

export interface NavigableCardNeighbor {
  scanId: string;
  collectionGuid: string;
}

export interface NavigableCardContext {
  card: { collectionGuid: string };
  previous: NavigableCardNeighbor | null;
  next: NavigableCardNeighbor | null;
  total: number;
  index: number;
}

export type CardContextQueryOptions<
  TContext,
  TKey extends QueryKey,
> = UseQueryOptions<TContext | null, Error, TContext | null, TKey> &
  FetchQueryOptions<TContext | null, Error, TContext | null, TKey>;

export interface CollectionCsvImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collectionGuid: string;
  initialDeckLink?: string;
}

export interface CollectionCsvImportFile {
  fileName: string;
  parsed: CollectionCsvParseResult;
  deckLinkSource?: DeckLinkSource;
}

export interface DeckImportPreviewTableProps {
  rows: CollectionCsvImportRow[];
  matchedRows: CollectionCsvMatchedRow[];
}

export interface DeckLinkImportFormProps {
  initialDeckLink?: string;
  disabled?: boolean;
  onDeckLoaded: (deck: DeckLinkImport) => void;
}

export interface CardFilterOption {
  key: string;
  label: string;
  count?: number;
}

export interface CardFilterCheckboxGroupProps {
  legend: string;
  options: CardFilterOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  searchPlaceholder?: string;
  hidesLegend?: boolean;
}

export interface CardFilterRadioGroupProps<T extends string> {
  legend: string;
  name: string;
  options: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  hidesLegend?: boolean;
}

export interface CardPriceHistoryRequest {
  gameKey: string;
  lang: string;
  cardId: string;
}

export interface PriceHistorySparklineProps {
  values: number[];
  selectedIndex: number;
  onSelectedIndexChange: (index: number | null) => void;
  ariaLabel: string;
  ariaValueText: string;
  dimensions?: PriceHistorySparklineDimensions;
}

export interface StaticValueSparklineProps {
  values: number[];
  dimensions: PriceHistorySparklineDimensions;
}

export interface PriceHistorySparklineDimensions {
  width: number;
  height: number;
  verticalPadding: number;
  strokeWidth: number;
}

export interface CardPriceHistoryProps {
  card: PlayingCard;
  gameKey: string;
  lang: string;
  isFoil: boolean;
  foilType?: string | null;
  stamp?: string | null;
}

export interface QuickAddDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collectionGuid?: string;
  locationGuid?: string;
  addsToIntakeLot?: boolean;
}

export interface QuickAddPanelProps {
  initialCollectionGuid?: string;
  initialLocationGuid?: string;
  addsToIntakeLot?: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
}

export interface QuickAddCardsOptions {
  addsToIntakeLot: boolean;
}

export interface QuickAddRequest {
  collectionGuid: string;
  collectionName: string;
  locationGuid?: string;
  locationName?: string;
  card: PlayingCard;
  quantity: number;
  isFoil: boolean;
  condition: CardCondition;
  cardmarketCondition: CardmarketCondition | null;
}

export type QuickAddLogEntryStatus =
  | "saving"
  | "added"
  | "failed"
  | "undoing"
  | "undone";

export interface QuickAddLogEntry extends QuickAddRequest {
  id: string;
  status: QuickAddLogEntryStatus;
  scanIds: string[];
}

export interface QuickAddOptionsProps {
  collectionGuid: string | undefined;
  onCollectionChange: (collectionGuid: string) => void;
  locationGuid: string;
  onLocationChange: (locationGuid: string) => void;
  showsCollections: boolean;
  showsLocations: boolean;
  conditionGrade: string;
  onConditionChange: (fields: CardConditionFields) => void;
  isFoilByDefault: boolean;
  onFoilByDefaultChange: (isFoil: boolean) => void;
  language: string;
  onLanguageChange: (language: string) => void;
}

export interface QuickAddResultItemProps {
  card: PlayingCard;
  isFoil: boolean;
  onSelect: () => void;
}

export interface QuickAddLogProps {
  entries: QuickAddLogEntry[];
  onUndo: (entry: QuickAddLogEntry) => void;
}

export interface CollectionCardReference {
  collectionGuid: string;
  scanId: string;
}

export interface CollectionCardDetailDrawerProps {
  card: CollectionCardReference | null;
  missingCardMessage: string;
  onClose: () => void;
}

export interface CollectionCardDetailBodyProps extends CollectionCardReference {
  missingCardMessage: string;
  onClose: () => void;
}

export type CardDetailViewMode = (typeof CARD_DETAIL_VIEW_MODES)[number];

export type CardDetailOverlayMode = Exclude<CardDetailViewMode, "page">;

export interface CardDetailOverlayProps {
  mode: CardDetailOverlayMode;
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export interface CardActivityTimelineProps {
  collectionGuid: string | undefined;
  scanId: string;
  onBack: () => void;
}

export type CardActions = ReturnType<typeof useCardActions>;

export interface CardHoverActionsProps {
  entry: GroupedScannedCard;
  actions: CardActions;
  anchorRef: RefObject<HTMLDivElement | null>;
  isHovered: boolean;
  openMenuCount: number;
  onMenuOpenChange: (open: boolean) => void;
  onPointerEnter: (event: PointerEvent) => void;
  onPointerLeave: () => void;
  onRequestMove: () => void;
  onRequestRemove: () => void;
}

export interface CardHoverActionButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  isDestructive?: boolean;
  children: ReactNode;
}

export interface CardHoverActionsPlacementInput {
  anchor: { bottom: number; left: number; right: number };
  toolbar: { width: number; height: number };
  viewport: { width: number; height: number };
}

export interface CardHoverActionsPlacement {
  top: number;
  left: number;
}

export interface PendingCardCorrection {
  currentCard: PlayingCard;
  correctedCard: PlayingCard;
  applyCorrection: () => void;
}

export interface ViewedCollectionBulkEdits {
  confirmCard: (scanId: string) => void;
  setCardsFoilType: (scanIds: string[], foilType: string | null) => void;
  setCardsCondition: (
    scanIds: string[],
    condition: CardCondition,
    cardmarketCondition?: CardmarketCondition | null,
  ) => void;
  setCardsTags: (scanIds: string[], tags: CardTag[], enabled: boolean) => void;
  deleteCards: (scanIds: string[]) => void;
}

export interface RememberedCardView {
  sortKey: string | null;
  filters: CardFilters;
}

export interface RememberedCardViewOptions extends RememberedCardView {
  collectionGuid: string | undefined;
  activeFilterCount: number;
  setSortKey: (sortKey: string | null) => void;
  setFilters: (filters: CardFilters) => void;
}

export interface CardSearchInputProps {
  value: string;
  onChange: (query: string) => void;
  isLoading: boolean;
}

export interface ScannedCardGridTileProps {
  entry: GroupedScannedCard;
  isSelected: boolean;
  canListOnMarketplaces: boolean;
  showsRouteReasons: boolean;
  onOpenScan: (scanId: string) => void;
  onSelectScan: (scanId: string, options: SelectToggleOptions) => void;
}

export interface CardBulkEditMenuProps {
  foilOptions: readonly string[] | null;
  tags: readonly CardTag[];
  disabled?: boolean;
  buttonClassName?: string;
  onSetFoilType: (foilType: string | null) => void;
  onSetCondition: (fields: CardConditionFields) => void;
  onSetTag: (tag: CardTag, enabled: boolean) => void;
}

export interface CardSwipeNavigationOptions {
  isEnabled: boolean;
  onPrevious?: () => void;
  onNext?: () => void;
}

export interface CardSwipePointerStart {
  pointerId: number;
  x: number;
  y: number;
  axis: "x" | "y" | null;
}

export type CardSwipeSurfaceHandlers = Pick<
  DOMAttributes<HTMLElement>,
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onClickCapture"
>;
