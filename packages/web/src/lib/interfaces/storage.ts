import type { QueuedHandScanCard, ScanOutcome, SettledCardCapture } from "@/lib/interfaces/scanner";
import type { ReactNode } from "react";
import type { RuleFieldScope } from "@/lib/interfaces/bins";
import type { ClientPagination } from "@/lib/interfaces/pagination";
import type { EmptyBinLocationFormValues } from "@/schemas/storage.schema";
import type { UseFormReturn } from "react-hook-form";
import type { ScanStats } from "@/lib/interfaces/scanner";
import type {
  CardFilterSidebarToggleProps,
  CardGridDensity,
  CardViewMode,
  SelectToggleOptions,
} from "@/lib/interfaces/cards";
import type {
  CardStorageLocation,
  CardFilters,
  PickListEntry,
  PickListEntryInput,
  StoragePickListRow,
  StorageVerifyNameCount,
  Collection,
  CollectionCardsQuery,
  FieldMeta,
  EmptyAllBinsOptions,
  EmptyBinOptions,
  StorageLocation,
  StorageLocationCardReference,
  StorageLocationCard,
  StorageLocationSearchResult,
  ScanCheckCard,
  ScannedCard,
  StorageLocationNameFormValues,
  StorageLocationSeriesInput,
  StorageLocationSeriesResult,
  StorageLocationSettingsInput,
  StorageLocationBulkUpdateInput,
} from "@magic-vault/shared";

export interface EmptyBinDialogStep {
  index: number;
  total: number;
}

export interface StorageLocationSelectProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  invalid?: boolean;
}

export interface ResetAutoAssignToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export interface EmptyAllBinsDialogProps {
  open: boolean;
  bins: { binNumber: number; count: number }[];
  preferLocation: boolean;
  collectionGuid: string | undefined;
  canResetAutoAssignedRules: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (options: EmptyAllBinsOptions) => Promise<boolean>;
}

export interface MoveCardsToLocationInput {
  guid: string;
  scanIds: string[];
  collectionGuid: string | undefined;
  sourceLocationGuid?: string;
}

export interface RemoveCardFromLocationInput {
  locationGuid: string;
  scanId: string;
  collectionGuid: string | undefined;
  alsoRemoveFromCollection: boolean;
}

export interface RemoveFromLocationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cardName: string;
  locationName: string;
  collectionName: string;
  focusConfirm?: boolean;
  onConfirm: (alsoRemoveFromCollection: boolean) => void;
}

export interface MoveCollectionsToLocationInput {
  guid: string;
  collectionGuids: string[];
}

export interface LocationMoveFormOptions {
  open: boolean;
  excludedLocationGuid?: string;
  showLocations?: boolean;
  collections?: Collection[];
  onMove: (locationGuid: string) => Promise<boolean>;
  onMoveToCollection?: (collectionGuid: string) => Promise<boolean>;
  onMoved: () => void;
}

export interface LocationMoveFieldsProps {
  form: UseFormReturn<EmptyBinLocationFormValues>;
  locations: StorageLocation[];
  showLocations?: boolean;
  collections?: Collection[];
  idPrefix: string;
}

export interface MoveToLocationDialogProps {
  open: boolean;
  count: number;
  scanIds?: string[];
  excludedLocationGuid?: string;
  isMoving: boolean;
  showLocations?: boolean;
  sourceCollectionGuid?: string | string[];
  onOpenChange: (open: boolean) => void;
  onMove: (locationGuid: string) => Promise<boolean>;
  onMoveToCollection?: (collectionGuid: string) => Promise<boolean>;
  onMovedByRules?: () => void;
}

export interface MoveByRulesSource {
  scanIds: string[];
  sourceCollectionGuids: string[];
  sourceLocationGuid?: string;
}

export interface MoveRulesSample {
  cards: ScannedCard[];
  isLoading: boolean;
  isError: boolean;
}

export interface MoveRulePreviewProps extends MoveRulesSample {
  total: number;
  isForExport?: boolean;
}

export interface MoveByRulesFormProps extends MoveByRulesSource {
  scope: RuleFieldScope;
  locations: StorageLocation[];
  showLocations: boolean;
  collections: Collection[];
  onMoved?: () => void;
  onClose: () => void;
}

export interface MoveTargetSelectProps {
  id: string;
  value: string;
  onValueChange: (target: string) => void;
  locations: StorageLocation[];
  showLocations?: boolean;
  collections?: Collection[];
  offersNewLocation?: boolean;
  offersStay?: boolean;
}

export interface EmptyBinToLocationDialogProps {
  binNumber: number | null;
  step?: EmptyBinDialogStep;
  title?: string;
  description?: string;
  dismissLabel?: string;
  preferLocation?: boolean;
  asksForLocation?: boolean;
  requestedLocationGuid?: string | null;
  collectionGuid: string | undefined;
  onOpenChange: (open: boolean) => void;
  onConfirm: (options: EmptyBinOptions) => Promise<void>;
}

export interface StorageExportMenuProps {
  location: StorageLocation;
}

export interface StorageLocationActionHandlers {
  onShare: (location: StorageLocation) => void;
  onRename: (location: StorageLocation) => void;
  onDelete: (location: StorageLocation) => void;
}

export interface StorageLocationActionsMenuProps extends StorageLocationActionHandlers {
  location: StorageLocation;
  onReview?: () => void;
  onVerify?: () => void;
  disabled?: boolean;
  className?: string;
}

export interface StorageLocationRowProps {
  location: StorageLocation;
  isSelected: boolean;
  onSelect: () => void;
  actions?: StorageLocationActionHandlers & { disabled: boolean };
  isChecked?: boolean;
  onToggleChecked?: (shiftKey: boolean) => void;
  planCount?: number;
}

export interface StorageLocationListProps {
  locations: StorageLocation[];
  pagination: ClientPagination<StorageLocation>;
  selectedGuid: string | undefined;
  isLoading: boolean;
  onSelect: (guid: string) => void;
  actions?: StorageLocationActionHandlers & { disabled: boolean };
  checkedGuids?: ReadonlySet<string>;
  onToggleChecked?: (guid: string, shiftKey: boolean) => void;
}

export interface StorageLocationSelection {
  checkedGuids: ReadonlySet<string>;
  checkedLocations: StorageLocation[];
  allVisibleChecked: boolean;
  toggle: (guid: string, shiftKey: boolean) => void;
  toggleAllVisible: () => void;
  clear: () => void;
}

export type StoragePlanMembershipAction = "add" | "remove";

export interface StorageLocationSelectionBarProps {
  selection: StorageLocationSelection;
  showsPrintLabels: boolean;
}

export interface StorageLocationBulkSizesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  onSubmit: (input: Pick<StorageLocationBulkUpdateInput, "capacity" | "batchSize">) => Promise<boolean>;
}

export interface StoragePlanMembershipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: StoragePlanMembershipAction;
  count: number;
  onSubmit: (presetGuid: string) => Promise<boolean>;
}

export interface StorageLocationNameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialValues?: StorageLocationNameFormValues;
  title: string;
  submitLabel: string;
  onSubmit: (values: StorageLocationNameFormValues) => Promise<boolean>;
}

export interface OptionalNumberInputProps {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  onBlur?: () => void;
  min?: number;
  max: number;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
}

export interface StorageLocationSeriesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  createSeries: (
    input: StorageLocationSeriesInput,
  ) => Promise<StorageLocationSeriesResult | null>;
}

export interface StorageLocationFillTextProps {
  location: Pick<StorageLocation, "capacity" | "usedSlots">;
  className?: string;
}

export interface StorageSelectionSearchParams {
  locationGuid: string | null;
  shownLocationGuid: string | null | undefined;
  scanId?: string | null;
  reviewParamValue?: string | null;
}

export interface StorageLocationCardQueryState {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  sortKey: string | null;
  setSortKey: (sortKey: string | null) => void;
  sortableFields: FieldMeta[];
  filterableFields: FieldMeta[];
  showsAdvancedFilters: boolean;
  filters: CardFilters;
  setFilters: (filters: CardFilters) => void;
  activeFilterCount: number;
  cardsQuery: CollectionCardsQuery;
  stats: ScanStats | null;
}

export interface StorageCardQueryToolbarProps extends CardFilterSidebarToggleProps {
  cardQuery: StorageLocationCardQueryState;
  isLoadingCards: boolean;
  allSelected: boolean;
  canSelectAll: boolean;
  onToggleSelectAll: () => void;
  viewMode: CardViewMode;
  onViewModeChange: (mode: CardViewMode) => void;
  density: CardGridDensity;
  onDensityChange: (density: CardGridDensity) => void;
}

export interface StoredCardSelectionProps {
  isSelected?: (entry: StorageLocationSearchResult) => boolean;
  onToggleSelect?: (
    entry: StorageLocationSearchResult,
    options: SelectToggleOptions,
  ) => void;
  onTogglePageSelect?: () => void;
}

export interface StorageCardGridProps extends StoredCardSelectionProps {
  entries: StorageLocationSearchResult[];
  density: CardGridDensity;
  onOpenCard: (entry: StorageLocationSearchResult) => void;
}

export interface StorageCardGridTileProps {
  entry: StorageLocationSearchResult;
  isSelected: boolean;
  canListOnMarketplaces: boolean;
  onOpenCard: (entry: StorageLocationSearchResult) => void;
  onToggleSelect?: (
    entry: StorageLocationSearchResult,
    options: SelectToggleOptions,
  ) => void;
}

export interface StorageCardSelectionBarProps {
  location: StorageLocation;
  selectedReferences: StorageLocationCardReference[];
  onClear: () => void;
}

export interface StoragePlanDeleteWarningProps {
  locations: Pick<StorageLocation, "guid" | "name">[];
}

export interface StorageLocationPresetUsesProps {
  locationGuid: string;
}

export interface StorageLocationCardsProps {
  location: StorageLocation;
  cardQuery: StorageLocationCardQueryState;
  onOpenCard: (entry: StorageLocationSearchResult) => void;
}

export interface CardStorageLocationSectionProps {
  scanId: string;
  collectionGuid: string | undefined;
  canEdit?: boolean;
}

export interface CardStorageLocationLinkRowProps extends CardStorageLocationSectionProps {
  location: CardStorageLocation;
}

export interface CardLocationSectionProps extends CardStorageLocationSectionProps {
  children?: ReactNode;
}

export interface CardStorageLocationRowProps {
  scanId: string;
  collectionGuid: string | undefined;
  canEdit: boolean;
  binNumber?: number;
  onMoveToLocation?: () => void;
}

export interface StorageCardListProps extends StoredCardSelectionProps {
  entries: StorageLocationSearchResult[];
  onOpenLocation?: (guid: string) => void;
  onOpenCard: (entry: StorageLocationSearchResult) => void;
  stickyHeaderTop?: string;
}

export interface MobileStorageCardListProps extends StorageCardListProps {
  sellPriceOf?: (scanId: string) => number | null | undefined;
}

export interface StorageSearchResultsProps {
  query: string;
  onOpenLocation: (guid: string) => void;
  onOpenCard: (entry: StorageLocationSearchResult) => void;
}

export interface StorageCardDetailProps {
  location: StorageLocation;
  cardsQuery: CollectionCardsQuery;
  scanId: string;
  reviewMode: boolean;
  onNavigate: (scanId: string) => void;
  onShowReviewGrid: () => void;
  onClose: () => void;
  onReviewed?: (scanId: string) => void;
  onRemoved?: (scanId: string) => void;
}

export interface StorageReviewQueueSession {
  id: number;
  locationGuid: string;
  reviewedScanIds: ReadonlySet<string>;
  removedScanIds: ReadonlySet<string>;
}

export interface StorageReviewQueue {
  cards: StorageLocationCard[];
  totalCards: number;
  isPending: boolean;
  isError: boolean;
  retry: () => void;
  reviewedScanIds: ReadonlySet<string>;
  removedScanIds: ReadonlySet<string>;
  markReviewed: (scanId: string) => void;
  markRemoved: (scanId: string) => void;
}

export interface StoragePickListState {
  decklist: string;
  entries: PickListEntryInput[];
  lines: PickListEntry[];
  cards: StorageLocationSearchResult[];
  pickedScanIds: ReadonlySet<string>;
  pickedCount: number;
  isLoading: boolean;
  isError: boolean;
  retry: () => void;
  isFinishing: boolean;
  setDecklist: (decklist: string) => void;
  setPicked: (scanId: string, picked: boolean) => void;
  clear: () => void;
  finish: () => void;
}

export type ScanCardsMode = "pick" | "verify" | "orderPick";

export type ScanCardsResultKind =
  | "checked"
  | "already-checked"
  | "not-listed"
  | "no-match"
  | "failed";

export interface ScanCardsResult {
  resultId: number;
  kind: ScanCardsResultKind;
  cardName?: string;
  locationName?: string;
  position?: string;
  checkedScanId?: string;
}

export interface ScanCardsCard extends ScanCheckCard {
  locationName: string;
  position: number;
  locationBatchSize?: number | null;
}

export interface ScanCardsSource {
  cards: ScanCardsCard[];
  checkedScanIds: ReadonlySet<string>;
  setChecked: (scanId: string, checked: boolean) => void;
  onNotListed?: (cardName: string) => void;
}

export interface ScanCards {
  canScan: boolean;
  canQueueCard: boolean;
  isScanning: boolean;
  result: ScanCardsResult | null;
  scanSettledCard: (card: QueuedHandScanCard) => void;
  undoCheck: (scanId: string) => void;
  scanVideoFrame: (
    video: HTMLVideoElement,
    canvas: HTMLCanvasElement,
  ) => Promise<void>;
}

export interface IdentifyVideoCardInput {
  collectionGuid: string | null;
  scopeKey?: string | null;
  onIdentified: (outcome: ScanOutcome, isCurrent: () => boolean) => void | Promise<void>;
  onFailed: () => void;
}

export interface IdentifyVideoCard extends Pick<ScanCards, "isScanning" | "scanVideoFrame"> {
  identifySettledCard: (settled: SettledCardCapture) => Promise<void>;
}

export interface QueuedCardScan<Context> extends QueuedHandScanCard {
  context: Context;
}

export interface CardScanQueueInput<Context> {
  collectionGuid: string | null;
  scopeKey?: string | null;
  captureContext: () => Context;
  onIdentified: (outcome: ScanOutcome, isCurrent: () => boolean, context: Context) => void | Promise<void>;
  onFailed: () => void;
}

export type CardScanQueue = Pick<ScanCards, "isScanning" | "canQueueCard" | "scanVideoFrame" | "scanSettledCard">;

export interface AutomaticCardScan {
  canCapture: boolean;
  offersScanAgain: boolean;
  scanAgainLabel: string;
  onCapture: (card: QueuedHandScanCard) => void;
}

export interface CardScanCameraProps {
  automatic: AutomaticCardScan;
  canScan: boolean;
  isScanning: boolean;
  scanLabel: string;
  cameraFailedMessage: string;
  videoClassName: string;
  onScan: (video: HTMLVideoElement, canvas: HTMLCanvasElement) => void;
}

export interface ScanCardsPanelProps {
  source: ScanCardsSource;
  mode: ScanCardsMode;
}

export interface StoragePickListFormProps {
  initialDecklist: string;
  onSubmit: (decklist: string) => void;
  onCancel?: () => void;
  onImportCsv?: () => void;
}

export interface StoragePickListRowsProps {
  rows: StoragePickListRow[];
  showLocation: boolean;
  checkLabel: string;
  onCheckedChange: (scanId: string, checked: boolean) => void;
}

export interface StorageCheckListProps {
  rows: StoragePickListRow[];
  checkedCount: number;
  total: number;
  progressLabel: string;
  showLocation: boolean;
  checkLabel: string;
  onCheckedChange: (scanId: string, checked: boolean) => void;
}

export interface StoragePickListSheetProps {
  pickList: StoragePickListState;
}

export interface StorageVerifyState {
  cards: StorageLocationSearchResult[];
  verifiedScanIds: ReadonlySet<string>;
  verifiedCount: number;
  notInLocation: StorageVerifyNameCount[];
  isLoading: boolean;
  isError: boolean;
  retry: () => void;
  isTruncated: boolean;
  setVerified: (scanId: string, verified: boolean) => void;
  addNotInLocation: (cardName: string) => void;
  startOver: () => void;
}

export interface StorageLocationVerifyProps {
  location: StorageLocation;
}

export type StorageLocationView = "cards" | "verify";

export interface StorageLocationViewState {
  view: StorageLocationView;
  changeView: (view: StorageLocationView) => void;
}

export interface StorageLocationDialogsState {
  createOpen: boolean;
  setCreateOpen: (open: boolean) => void;
  renameOpen: boolean;
  setRenameOpen: (open: boolean) => void;
  deleteOpen: boolean;
  setDeleteOpen: (open: boolean) => void;
  shareOpen: boolean;
  setShareOpen: (open: boolean) => void;
  seriesOpen: boolean;
  setSeriesOpen: (open: boolean) => void;
  menuLocation: StorageLocation | null;
  setMenuLocation: (location: StorageLocation | null) => void;
  openLocationAction: (
    location: StorageLocation,
    openDialog: (open: boolean) => void,
  ) => void;
}

export interface StorageLocationDialogsProps {
  dialogs: StorageLocationDialogsState;
  selected: StorageLocation | undefined;
  create: (input: StorageLocationSettingsInput) => Promise<string | null>;
  update: (guid: string, input: StorageLocationSettingsInput) => Promise<boolean>;
  createSeries: StorageLocationSeriesDialogProps["createSeries"];
  remove: (guid: string) => Promise<boolean>;
  onCreated?: (guid: string) => void;
  onSelectedDeleted: () => void;
}
