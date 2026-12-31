import type { ReactNode } from "react";
import type { ImageProps } from "expo-image";
import type { SharedValue } from "react-native-reanimated";
import type { AUTO_CHECK_GLOW_LAYERS, CARD_DETAIL_MENU_SHEETS } from "@/lib/constants/cards";
import type { IconName } from "@/lib/interfaces/ui";
import type {
  CardCondition,
  CardmarketCondition,
  CardSearchScope,
  CardTag,
  CollectionCardPosition,
  ExportAdapter,
  MarketplaceKey,
  OcrOverlayRegion,
  PlayingCard,
  PlayingCardWithDistance,
  PriceSource,
  ReviewAutoCheckOutcome,
  ReviewGridAttributes,
  ReviewGridCard,
  ScanImageSide,
  ScanDraftFormValues,
  ScannedCard,
  TokenBack,
} from "@magic-vault/shared";

export type ReviewLayout = "grid" | "single";

export type PhoneReviewLayout = "swipe" | "grid";

export type ReviewSwipeDirection = "approve" | "fix";

export interface ReviewSwipeExit {
  scanId: string;
  direction: ReviewSwipeDirection;
}

export interface ReviewSwipeBadgeProps {
  direction: ReviewSwipeDirection;
  offset: SharedValue<number>;
}

export interface ReviewSwipeCardProps {
  card: ReviewGridCard;
  attributes: ReviewGridAttributes;
  autoCheckOutcome?: ReviewAutoCheckOutcome;
  isAutoChecking: boolean;
  areTokenBacksEnabled: boolean;
  isTop: boolean;
  exitDirection: ReviewSwipeDirection | null;
  onSwipe: (direction: ReviewSwipeDirection) => void;
}

export interface ReviewSwipeDeckProps {
  cards: ReviewGridCard[];
  attributesOf: (card: ReviewGridCard) => ReviewGridAttributes;
  autoCheckOutcomes: ReadonlyMap<string, ReviewAutoCheckOutcome>;
  checkingScanIds: ReadonlySet<string>;
  areTokenBacksEnabled: boolean;
  onApprove: (card: ReviewGridCard) => void;
  onFix: (card: ReviewGridCard) => void;
}

export interface ReviewGridData {
  cards: ReviewGridCard[];
  total: number;
}

export interface ReviewGridTileProps {
  card: ReviewGridCard;
  attributes: ReviewGridAttributes;
  onAccept: () => void;
  onCorrect: () => void;
  onPickAttribute: (field: ReviewGridAttributeField) => void;
  languageError?: string | null;
  autoCheckOutcome?: ReviewAutoCheckOutcome;
  isAutoChecking?: boolean;
  areEditionsEnabled: boolean;
  areTokenBacksEnabled: boolean;
}

export interface ReviewAutoCheckOptions {
  cards: ReviewGridCard[];
  hiddenScanIds: ReadonlySet<string>;
  remainingTotal: number;
  loadReviewCardPage?: (page: number) => Promise<ReviewGridCard[]>;
  onConfirmed: (scanIds: string[]) => void;
  onFinished: () => void;
}

export type ReviewGridAttributeField = Exclude<keyof ReviewGridAttributes, "cardmarketCondition">;

export interface ReviewAutoCheckGlowProps {
  isActive: boolean;
}

export interface ReviewAutoCheckGlowLayerProps {
  layer: (typeof AUTO_CHECK_GLOW_LAYERS)[number];
  index: number;
  width: number;
  height: number;
  bottomCornerRadius: number;
  cycleProgress: SharedValue<number>;
}

export interface ReviewGridAttributePicker {
  card: ReviewGridCard;
  field: ReviewGridAttributeField;
}

export interface CardUpdateBody {
  card?: PlayingCardWithDistance;
  binNumber?: number;
  confirmed?: boolean;
  reviewed?: boolean;
  isFoil?: boolean;
  foilType?: string | null;
  stamp?: string | null;
  condition?: CardCondition;
  cardmarketCondition?: CardmarketCondition;
  language?: string;
}

export interface CardCorrectionSearchProps {
  scope: CardSearchScope;
  defaultLanguage?: string;
  initialQuery: string;
  inline?: boolean;
  disabled?: boolean;
  onSelect: (card: PlayingCard) => void;
}

export interface CardCorrection {
  correct: (entry: ScannedCard, card: PlayingCard) => Promise<void>;
  promptAfterScanStateEdit: (editedEntry: ScannedCard) => Promise<void>;
  isPending: boolean;
}

export type CardDetailMenuSheet = (typeof CARD_DETAIL_MENU_SHEETS)[number];

export type CardDetailSheet = CardDetailMenuSheet | "actions" | "tags";

export interface MatchesOpenState {
  scanId: string;
  isOpen: boolean;
}

export interface CandidateStripProps {
  candidates: PlayingCard[];
  condition: CardCondition;
  selectedId: string | undefined;
  selectedLabel: string;
  thumbWidth: number;
  onSelect: (card: PlayingCard) => void;
  disabled?: boolean;
}

export interface BinLocationDiagramProps {
  binNumber: number;
}

export interface CardPurchaseLinksProps {
  card: PlayingCard;
}

export interface CardPriceDetailsProps {
  card: PlayingCard;
  isFoil: boolean;
  foilType?: string | null;
  stamp?: string | null;
  condition?: CardCondition | null;
}

export interface PriceHeadline {
  label: string;
  note?: string;
  price: number | null;
  foilPrice: number | null;
  priceAtScan?: number | null;
  foilPriceAtScan?: number | null;
  format: (value: number) => string;
}

export interface PriceTableRow {
  label: string;
  values: (number | null)[];
}

export interface PriceTableData {
  heading: string;
  columns: string[];
  rows: PriceTableRow[];
  highlightColumn: number;
  format: (value: number) => string;
  missingValueLabel?: string;
}

export interface PriceSourceSection {
  source: PriceSource;
  headline: PriceHeadline;
  table: PriceTableData;
  extraTables?: PriceTableData[];
}

export interface CardExportRun {
  adapter: ExportAdapter;
  listedOn?: MarketplaceKey | null;
}

export interface ExportSheetProps {
  visible: boolean;
  title: string;
  adapters: ExportAdapter[];
  loading: boolean;
  exporting: boolean;
  failed: boolean;
  combineDuplicates: boolean;
  onCombineDuplicatesChange: (value: boolean) => void;
  cardCount: number;
  asksForMarketplace?: boolean;
  onExport: (run: CardExportRun) => void;
  onClose: () => void;
}

export interface ExportFormatGroupsProps {
  adapters: ExportAdapter[];
  disabled?: boolean;
  cardCount: number;
  asksForMarketplace?: boolean;
  onExport: (run: CardExportRun) => void;
}

export interface CardDetailPrefetchTarget {
  collectionGuid: string;
  reviewMode: boolean;
  storageGuid?: string;
  intakeGuid?: string;
}

export interface CardDetailPrefetchStep {
  collectionGuid: string;
  position: CollectionCardPosition;
  nextScanId: string | null;
}

export interface OcrRegionCropsProps {
  imageUrl: string;
  regions: OcrOverlayRegion[];
}

export interface CardDetailSkeletonProps {
  variant: CardDetailSkeletonVariant;
}

export type CardDetailSkeletonVariant = "copy" | "catalog";

export interface CardDetailStatus {
  key: string;
  icon: IconName;
  label: string;
  tone: CardDetailStatusTone;
}

export type CardDetailStatusTone = "warning" | "success" | "info" | "secondary";

export interface CardDetailHeaderThumbnail {
  imageUrl: string | null;
  placeholderUrl?: string | null;
  accessibilityLabel: string;
  onPress?: () => void;
}

export interface CardDetailHeaderLocation {
  icon: IconName;
  label: string;
  accessibilityLabel?: string;
}

export interface CardDetailHeaderProps {
  name: string;
  printing?: string | null;
  subtitle?: string | null;
  price?: number | null;
  showsPrice: boolean;
  location?: CardDetailHeaderLocation | null;
  statuses: CardDetailStatus[];
  thumbnail?: CardDetailHeaderThumbnail | null;
}

export interface CardDetailStatusLineProps {
  statuses: CardDetailStatus[];
}

export interface CardAttributeChipProps {
  label: string;
  accessibilityLabel: string;
  icon?: IconName;
  disabled?: boolean;
  accessibilityHint?: string;
  onPress?: () => void;
}

export interface FinishChoicePromptProps {
  finishOptions: string[];
  disabled: boolean;
  onChoose: (foilType: string) => void;
}

export interface OtherSidePickerProps {
  sides: TokenBack[];
  selectedSide: string | null;
  disabled?: boolean;
  onChoose: (side: string) => void;
  onChooseNone?: () => void;
}

export interface OtherSideSheetProps {
  visible: boolean;
  sides: TokenBack[];
  selectedSide: string | null;
  onChange: (side: string | null) => void;
  onClose: () => void;
}

export interface TokenBackPromptProps {
  tokenBacks: TokenBack[];
  disabled: boolean;
  onChoose: (tokenBack: string) => void;
  onChooseNone: () => void;
}

export interface CardDetailTitleBlockProps {
  name: string;
  printing?: string | null;
  subtitle?: string | null;
  price?: number | null;
}

export interface CardImageFrameProps {
  children?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export interface CardImageViewerImage {
  title: string;
  imageUrl: string | null;
  placeholderUrl?: string | null;
  isScanPhoto?: boolean;
  accessibilityLabel: string;
  onDownload?: () => void;
}

export interface CardImageViewerProps {
  visible: boolean;
  images: CardImageViewerImage[];
  initialIndex?: number;
  onClose: () => void;
}

export interface CardDetailArtProps {
  card: PlayingCard | undefined;
  caption?: string;
  onOpenImage?: (image: CardImageViewerImage) => void;
}

export interface CardDetailInfoSectionsProps {
  card: PlayingCard;
  gameKey?: string | null;
  lang?: string | null;
  isFoil: boolean;
  foilType?: string | null;
  stamp?: string | null;
  condition?: CardCondition | null;
  pricingSection?: ReactNode;
  afterPriceDetails?: ReactNode;
}

export interface SkeletonTextLineProps {
  fontSize: number;
  lineHeight: number;
  width: number | `${number}%`;
}

export interface CardTagToggle {
  tag: CardTag;
  enabled: boolean;
  isUndo?: boolean;
}

export interface CardReviewAccept {
  kind: "confirm" | "review";
  acceptedScanId: string;
}

export interface CardReviewAcceptState {
  status: "idle" | "pending" | "success" | "error";
  variables: CardReviewAccept | undefined;
}

export interface CardArtImageUrls {
  normal?: string | null;
  small?: string | null;
}

export interface CardArtSources {
  imageUrl: string | null;
  placeholderUrl: string | null;
}

export type CardArtProps = Omit<ImageProps, "source" | "placeholder" | "placeholderContentFit" | "transition"> & {
  imageUrl: string | null;
  placeholderUrl?: string | null;
  imageHeaders?: Record<string, string>;
};

export interface ScanPhotoProps {
  imageUrl: string | null;
  imageHeaders?: Record<string, string>;
  accessibilityLabel?: string;
  style?: ImageProps["style"];
}

export interface CardThumbnailProps {
  imageUrl: string | null;
  placeholderUrl?: string | null;
  isScanPhoto?: boolean;
  width?: number;
  accessibilityLabel?: string;
}

export interface ScanDraftSave {
  values: ScanDraftFormValues;
  dirtyFields: Partial<Record<keyof ScanDraftFormValues, boolean>>;
}

export type { AddCatalogCardInput } from "@magic-vault/shared";

export interface ScanImageShareRequest {
  collectionGuid: string;
  scanId: string;
  side: ScanImageSide;
  cardName: string | null | undefined;
}

export interface CardPriceHistoryRequest {
  gameKey: string;
  lang: string;
  cardId: string;
}

export interface PriceHistorySparklineProps {
  values: number[];
  selectedIndex: number;
  onSelectedIndexChange: (index: number) => void;
  accessibilityLabel: string;
  accessibilityValueText: string;
}

export interface CardPriceHistoryProps {
  card: PlayingCard;
  gameKey: string;
  lang: string;
  isFoil: boolean;
  foilType?: string | null;
  stamp?: string | null;
}

export interface CardSelectionReference {
  scanId: string;
  collectionGuid: string;
}

export interface BulkMoveSelection {
  references: CardSelectionReference[];
  storageLocationGuid?: string;
  onFinished: () => void;
}

export interface ExportRulesSelection extends BulkMoveSelection {
  exportName: string;
}

export interface ScanPhotoZipOptions {
  exportName: string;
  onStarted: () => void;
}

export interface ScanPhotoZipRowProps {
  isPlanLocked: boolean;
  disabled: boolean;
  onPress: () => void;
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

export interface CardSelectionState {
  isSelecting: boolean;
  references: CardSelectionReference[];
  selectedCount: number;
  isSelected: (scanIds: string[]) => boolean;
  startSelecting: () => void;
  stopSelecting: () => void;
  toggle: (references: CardSelectionReference[]) => void;
  replace: (references: CardSelectionReference[]) => void;
  clear: () => void;
}

export interface CardBulkActionsOptions {
  references: CardSelectionReference[];
  storageLocationGuid?: string;
  exportName: string;
  onFinished: () => void;
  onExported?: () => void;
}

export interface CardBulkActionRun {
  work: () => Promise<unknown>;
  successMessage: string;
}

export interface CardSelectionBarProps {
  selectedCount: number;
  allSelected: boolean;
  selectingAll: boolean;
  actionsDisabled: boolean;
  onToggleSelectAll: () => void;
  onOpenActions: () => void;
}

export interface CardBulkActionsSheetProps {
  visible: boolean;
  references: CardSelectionReference[];
  storageLocationGuid?: string;
  exportName: string;
  onClose: () => void;
  onFinished: () => void;
  unmatchedActions?: CardBulkUnmatchedActions;
  isExportFollowUp?: boolean;
}

export interface ExportedCardsSheetProps {
  visible: boolean;
  count: number;
  onMove?: () => void;
  onDelete: () => void;
  onKeep: () => void;
}

export interface CardNeighbourReference {
  scanId: string;
  collectionGuid: string;
}

export interface CardNeighbours {
  previous: CardNeighbourReference | null;
  next: CardNeighbourReference | null;
}

export interface CardSwipeNavigationProps {
  neighbours: CardNeighbours | null;
  onOpen: (card: CardNeighbourReference) => void;
  children: ReactNode;
}

export interface CardNeighbourButtonsProps {
  neighbours: CardNeighbours;
  onOpen: (card: CardNeighbourReference) => void;
}

export interface QuickAddRequest {
  collectionGuid: string;
  locationGuid?: string;
  card: PlayingCard;
  quantity: number;
  isFoil: boolean;
  condition: CardCondition;
  cardmarketCondition?: CardmarketCondition;
}

export type QuickAddLogEntryStatus = "saving" | "added" | "failed" | "undoing" | "undone";

export interface QuickAddLogEntry extends QuickAddRequest {
  id: string;
  status: QuickAddLogEntryStatus;
  scanIds: string[];
}

export interface QuickAddPreferences {
  collectionGuid: string | null;
  locationGuid: string | null;
  condition: CardCondition;
  cardmarketCondition: CardmarketCondition | null;
  isFoil: boolean;
}

export interface QuickAddLogProps {
  entries: QuickAddLogEntry[];
  onUndo: (entry: QuickAddLogEntry) => void;
}

export type QuickAddPicker = "collection" | "location" | "condition" | "language";

export type QuickAddScreenParams = {
  collectionGuid?: string;
  locationGuid?: string;
  addsToIntakeLot?: string;
};

export interface CardBulkUnmatchedActions {
  count: number;
  isBusy: boolean;
  onRetry: () => void;
  onRemove: () => void;
}

export type CardBulkActionsPicker = "exported" | "export" | "foil" | "condition" | "addTag" | "removeTag" | "location" | "collection";

export interface CardActivityTimelineProps {
  collectionGuid: string;
  scanId: string;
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
