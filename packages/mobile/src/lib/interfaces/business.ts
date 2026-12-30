import type {
  ComposedCsvOrder,
  CsvImportComposition,
  CsvImportField,
  CsvImportMapping,
  CsvImportTable,
  CsvOrderImportResult,
  ImportTemplateRow,
  IntakeLotReceipt,
  OrderLineInput,
  PickImportFormValues,
  PickSortGroup,
  StaffReport,
  ListedCard,
  ReadyToListScope,
} from "@magic-vault/shared";
import type { PICK_WALK_VIEWS, SALES_CUSTOM_RANGE } from "@/lib/constants/business";
import type {
  BusinessOverview,
  BusinessOverviewListingCollection,
  BusinessOverviewMarketplaceListings,
  BusinessOverviewRecentSale,
  BusinessOverviewSalesChannel,
  BusinessOverviewTask,
  BusinessOverviewTaskKey,
  BusinessStage,
  Marketplace,
  MarketplaceStatus,
} from "@magic-vault/shared";
import type { ReactNode } from "react";
import type { Control, FieldPath } from "react-hook-form";
import type { InfiniteData } from "@tanstack/react-query";
import type {
  AutoRepriceRun,
  CardSellPriceChange,
  PriceWarning,
  MarketplacePriceUpdate,
  MarketplacePriceUpdates,
  SellPriceConfig,
  BuyPerformance,
  BuySourceType,
  BusinessSettingsDraftValues,
  CardPricesUpdateResult,
  CardPricing,
  CardReservationRequestGroup,
  FulfilmentOrder,
  FulfilmentOrderDetail,
  FulfilmentOrderListFilter,
  IntakeLot,
  IntakeGoneCard,
  IntakeLotCard,
  IntakeLotDetail,
  OrderLine,
  PagedList,
  PickWalkEntry,
  PickWalkStop,
  PullSheetEntry,
  SaleRow,
  UnmovedBuy,
  MarketplaceKey,
  MarketplacePricing,
  PricingAttentionEntry,
  PricingAttentionView,
  PricingInput,
  PricingPipeline,
  PricingRule,
  PricingRuleFormValues,
  PricingTestCard,
  RepriceScope,
  BusinessPermissionKey,
  BusinessPermissions,
  SetPricesTab,
} from "@magic-vault/shared";
import type {
  BUSINESS_OVERVIEW_VIEW,
  BUSINESS_STAGE_VIEWS,
  BUSINESS_TIPS_TOPICS,
  BUSINESS_VIEWS,
  PRICE_REVIEW_VIEWS,
  PRICING_SETTINGS_TABS,
  SALES_RANGES,
} from "@/lib/constants/business";
import type { IconName, OptionItem } from "@/lib/interfaces/ui";

export type BusinessView = (typeof BUSINESS_VIEWS)[number];

export type BusinessStageView = (typeof BUSINESS_STAGE_VIEWS)[BusinessStage][number];

export type BusinessStageTab = BusinessStage | typeof BUSINESS_OVERVIEW_VIEW;

export interface AvailableBusinessStage {
  stage: BusinessStage;
  views: BusinessStageView[];
}

export interface BusinessStageSwitcherProps {
  view: BusinessView;
  stages: AvailableBusinessStage[];
  onOpenView: (view: BusinessView | BusinessStageView) => void;
}

export interface BusinessHubPageProps {
  header: ReactNode;
}

export interface BusinessNextStepsProps {
  steps: BusinessNextStep[];
}

export interface BusinessNextStep {
  key: string;
  icon: IconName;
  title: string;
  description?: string;
  onPress: () => void;
}

export type SalesRange = (typeof SALES_RANGES)[number] | typeof SALES_CUSTOM_RANGE;

export interface SalesReportFilter {
  fromDay: string | null;
  toDay: string | null;
  buyGuid: string | null;
  search: string;
}

export interface SalesViewProps {
  buyGuid: string | null;
  onOpenPicks: () => void;
}

export interface SaleRowItemProps {
  sale: SaleRow;
  showProfit: boolean;
  onOpenOptions: () => void;
}

export interface BuyStartDefaults {
  sourceType: BuySourceType;
  collectionGuid: string;
  storageLocationGuid: string;
}

export interface BuyPerformanceSectionProps {
  performance: BuyPerformance;
}

export interface UnmovedBuysCalloutProps {
  buys: UnmovedBuy[];
}

export interface BusinessHubProps {
  onBack?: () => void;
}

export type BusinessSplitRecordKind = "intake" | "pick";

export interface BusinessSplitState {
  view: BusinessView;
  selectedGuid: string | null;
  firstRecordGuid: string | null | undefined;
}

export interface BusinessSplitSelection {
  selectedGuid: string | null;
  onSelect: (guid: string) => void;
  onFirstRecordChange: (guid: string | null | undefined) => void;
}

export interface BusinessRecordDetailProps {
  guid: string;
  onBack?: () => void;
  onClosed: () => void;
}

export interface BusinessSplitDetailProps {
  kind: BusinessSplitRecordKind;
  guid: string | null | undefined;
  onClosed: () => void;
}

export interface PickWalk {
  openOrders: FulfilmentOrderDetail[];
  closedOrderCount: number;
  assignedElsewhereCount: number;
  entries: PickWalkEntry[];
  stops: PickWalkStop[];
  pickedScanIds: ReadonlySet<string>;
  pickedCount: number;
  nextEntry: PickWalkEntry | null;
  completedOrders: FulfilmentOrderDetail[];
  shortOrders: FulfilmentOrderDetail[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<unknown>;
  setPicked: (scanIds: string[], isPicked: boolean) => void;
}

export interface BusinessOverviewViewProps {
  stages: AvailableBusinessStage[];
  onOpenView: (view: BusinessView | BusinessStageView) => void;
  onOpenReadyPicks: () => void;
}

export interface BusinessOverviewTasksProps {
  tasks: BusinessOverviewTask[];
  onOpenTask: (key: BusinessOverviewTaskKey) => void;
}

export interface BusinessOverviewOpenWorkProps {
  overview: BusinessOverview;
}

export interface BusinessOverviewSalesProps {
  overview: BusinessOverview;
  canViewCosts: boolean;
  onOpenSales: () => void;
}

export interface BusinessOverviewSetupProps {
  listingReadiness: BusinessOverview["listingReadiness"];
  canManageCatalogs: boolean;
  onOpenCardsToList: () => void;
  onOpenCatalogs: () => void;
}

export interface CardsToListSheetProps {
  collections: BusinessOverviewListingCollection[];
  visible: boolean;
  onClose: () => void;
  onOpenCollection?: (guid: string) => void;
}

export interface ListingCollectionRowsProps {
  collections: BusinessOverviewListingCollection[];
  onOpenCollection: (guid: string) => void;
  offersMarkAll?: boolean;
}

export interface ListingsViewProps {
  onOpenIntakes: () => void;
}

export interface ListingMarketplaceRow {
  marketplace: Marketplace;
  listedCardCount: number;
  recentlyListedCardCount: number;
  readyCardCount: number;
  priceUpdateCount: number | null;
  status: MarketplaceStatus | null;
}

export interface ListingMarketplaceRowsInput {
  marketplaces: readonly Marketplace[];
  overview: BusinessOverview;
  priceUpdates: MarketplacePriceUpdates | null;
  statuses: readonly MarketplaceStatus[] | null;
}

export interface ListingMarketplaceRowsProps {
  rows: ListingMarketplaceRow[];
  canManage: boolean;
  canOpenSettings: boolean;
}

export interface BusinessOverviewStockProps {
  overview: BusinessOverview;
  canViewCosts: boolean;
  onOpenIntakes: () => void;
}

export interface BusinessRecentSalesProps {
  sales: BusinessOverviewRecentSale[];
  onOpenSales: () => void;
}

export interface MarketplaceListingTilesProps {
  listings: BusinessOverviewMarketplaceListings[];
}

export interface BusinessListViewProps {
  canAct: boolean;
}

export interface IntakeLotsViewProps extends BusinessListViewProps {
  splitSelection?: BusinessSplitSelection;
}

export interface ReservationsViewProps extends BusinessListViewProps {
  onOpenCatalogs?: () => void;
  selection?: ReservationSelection;
}

export interface PickImportColumns {
  table: CsvImportTable;
  isTabular: boolean;
  mapping: CsvImportMapping | null;
  layoutId: string;
  templates: ImportTemplateRow[];
  missingFields: CsvImportField[];
  missingFieldGroups: (readonly CsvImportField[])[];
  chooseLayout: (layoutId: string) => void;
  chooseColumn: (field: CsvImportField, columnIndex: number | null) => void;
  chooseComposition: (composition: CsvImportComposition) => void;
  saveLayout: (name: string) => Promise<boolean>;
}

export interface PickImportColumnsStepProps {
  columns: PickImportColumns;
}

export interface PickImportReviewStepProps {
  control: Control<PickImportFormValues>;
  columns: PickImportColumns;
  composed: CsvOrderImportResult | null;
  plainListLines: OrderLineInput[];
  asksForSalesChannel: boolean;
}

export interface PickImportOrderCardProps {
  control: Control<PickImportFormValues>;
  order: ComposedCsvOrder;
  index: number;
  isNameEditable: boolean;
}

export interface PickImportLinesProps {
  lines: OrderLineInput[];
}

export interface StaffThroughputCardProps {
  row: StaffReport["rows"][number];
}

export interface IntakeReceiptHtmlInput {
  receipt: IntakeLotReceipt;
  shopName: string;
  showsMoney: boolean;
  formatPrice: (value: number) => string;
  formatDate: (value: string) => string;
  language: string;
  strings: IntakeReceiptHtmlStrings;
}

export interface IntakeReceiptHtmlStrings {
  title: string;
  customer: string;
  date: string;
  reference: string;
  card: string;
  set: string;
  condition: string;
  offer: string;
  foil: string;
  cards: string;
  cardsTotal: string;
  creditBonus: string;
  paid: string;
  cashOffer: string;
  creditOffer: string;
  customerSignature: string;
  staffSignature: string;
}

export interface PickSelection {
  isSelecting: boolean;
  orders: FulfilmentOrder[];
  start: (order?: FulfilmentOrder) => void;
  stop: () => void;
  toggle: (order: FulfilmentOrder) => void;
}

export interface CardReservationGroups {
  groups: CardReservationRequestGroup[];
  isPending: boolean;
  isError: boolean;
  isRefetching: boolean;
  refetch: () => void;
}

export interface ReservationSelection {
  isSelecting: boolean;
  groups: CardReservationRequestGroup[];
  start: (group?: CardReservationRequestGroup) => void;
  stop: () => void;
  toggle: (group: CardReservationRequestGroup) => void;
}

export interface ReservationSelectionBarProps {
  selection: ReservationSelection;
  canAct: boolean;
}

export type PickWalkView = (typeof PICK_WALK_VIEWS)[number];

export interface PickSortGroupsProps {
  groups: PickSortGroup[];
  canPick: boolean;
  onUnpick: (scanId: string) => void;
}

export interface PermissionSwitchGroupsProps {
  permissions: BusinessPermissions;
  disabled?: boolean;
  onChange: (permissions: BusinessPermissions) => void;
}

export interface PermissionSwitchRowProps extends PermissionSwitchGroupsProps {
  permission: BusinessPermissionKey;
  isBasic?: boolean;
}

export interface PickSelectionBarProps {
  selection: PickSelection;
  canAct: boolean;
  canComplete: boolean;
  canCancel: boolean;
}

export interface OrdersViewProps extends BusinessListViewProps {
  selection?: PickSelection;
  splitSelection?: BusinessSplitSelection;
  initialFilter?: FulfilmentOrderListFilter | null;
}

export interface BusinessExtraFilter {
  key: string;
  label: string;
  isSelected: boolean;
  onToggle: () => void;
}

export interface BusinessStatusFilterProps<T extends string> {
  statuses: readonly T[];
  value: T | null;
  onChange: (value: T | null) => void;
  labelOf: (status: T) => string;
  title?: string;
  extraFilters?: BusinessExtraFilter[];
}

export interface BusinessListSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

export interface CardReservationGroupActions {
  hasMoreActions: (group: CardReservationRequestGroup) => boolean;
  onOpenMore: (group: CardReservationRequestGroup) => void;
  onOpenCard: (group: CardReservationRequestGroup, reservationGuid: string) => void;
  onCreatePick: (group: CardReservationRequestGroup) => void;
  onOpenPick: (orderGuid: string) => void;
  onCollect: (group: CardReservationRequestGroup, target: MobileCardReservationTarget) => void;
  onRelease: (group: CardReservationRequestGroup, target: MobileCardReservationTarget) => void;
  onReopen: (group: CardReservationRequestGroup, target: MobileCardReservationTarget) => void;
}

export interface CardReservationGroupProps {
  group: CardReservationRequestGroup;
  actions?: CardReservationGroupActions;
  selection?: ReservationSelection;
}

export interface CardReservationRequestSectionProps {
  title: string;
  groups: CardReservationRequestGroup[];
  actions?: CardReservationGroupActions;
  selection?: ReservationSelection;
}

export interface CardReservationCardActionsTarget {
  group: CardReservationRequestGroup;
  reservationGuid: string;
}

export type MobileCardReservationTarget =
  | { kind: "request"; requestGuid: string }
  | { kind: "reservation"; reservationGuid: string };

export interface IntakeLotRowProps {
  lot: IntakeLot;
  onPress: () => void;
  onPressIn: () => void;
  isActive?: boolean;
}

export type IntakeLotCardAmountMode = "editOffer" | "showOffer" | "showCost" | "none";

export interface IntakeGoneCardsProps {
  lotGuid: string;
}

export interface IntakeGoneCardRowProps {
  card: IntakeGoneCard;
}

export interface IntakeLotCardRowProps {
  card: IntakeLotCard;
  amountMode: IntakeLotCardAmountMode;
  showsMarket: boolean;
  buylistOffer: number | null;
  isEditing: boolean;
  checked?: boolean;
  onPress: () => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveOffer: (offer: number | null) => void;
  onRemove?: () => void;
}

export interface IntakeOfferEditStripProps {
  card: IntakeLotCard;
  buylistOffer: number | null;
  onCancel: () => void;
  onSave: (offer: number | null) => void;
}

export interface IntakeOfferChange {
  card: IntakeLotCard;
  offer: number | null;
}

export interface IntakeCardsSnapshot {
  cards: InfiniteData<PagedList<IntakeLotCard>> | undefined;
  lot: IntakeLotDetail | undefined;
}

export interface IntakeOfferSummaryProps {
  lot: IntakeLot;
  showsMoney: boolean;
  isLive: boolean;
}

export interface OpenIntakeNoticeProps {
  lot: IntakeLot;
}

export interface ScanBuyChipProps {
  buy: IntakeLot;
  onPress: () => void;
  onCancel?: () => void;
  isCancelling?: boolean;
}

export interface OrderRowProps {
  order: FulfilmentOrder;
  onPress: () => void;
  onPressIn: () => void;
  onCancel?: () => void;
  onStartSelecting?: () => void;
  isSelected?: boolean;
  isActive?: boolean;
}

export interface OrderLineRowProps {
  line: OrderLine;
  copies: PullSheetEntry[];
  pickedCount: number;
  isOpen: boolean;
  onOpenActions?: () => void;
}

export interface PickWalkEntryRowProps {
  entry: PickWalkEntry;
  isPicked: boolean;
  showOrderName: boolean;
  canPick: boolean;
  onToggle: () => void;
  onMissing: () => void;
}

export interface PickWalkNextCardProps {
  entry: PickWalkEntry;
  showOrderName: boolean;
  canPick: boolean;
  onMissing: () => void;
}

export interface BusinessSettingsDraft {
  control: Control<BusinessSettingsDraftValues>;
  canManage: boolean;
  canManagePermissions: boolean;
  hasBusinessTools: boolean;
  isLoading: boolean;
  isLoadError: boolean;
  isRetryingLoad: boolean;
  retryLoad: () => void;
  isDirty: boolean;
  isSaving: boolean;
  saveError: boolean;
  savedSell: SellPriceConfig;
  save: () => void;
  findInvalidField: () => Promise<string | null>;
  discard: () => void;
}

export interface PricingRulesOverviewProps {
  control: Control<BusinessSettingsDraftValues>;
  disabled: boolean;
  savedSell: SellPriceConfig;
  hasUnsavedChanges: boolean;
}

export interface MobilePricingAccess {
  isEnabled: boolean;
  canTestCards: boolean;
  canReviewPrices: boolean;
  canHoldPrices: boolean;
  canPriceMarketplaces: boolean;
  setPricesTabs: SetPricesTab[];
}

export interface PricingRuleListRowProps {
  rule: PricingRule;
  position: number;
  disabled: boolean;
  canOpen: boolean;
  onOpen: () => void;
  onToggle: () => void;
  onShowActions: () => void;
}

export interface PricingRuleListProps {
  control: Control<BusinessSettingsDraftValues>;
  disabled: boolean;
  hasUnsavedChanges: boolean;
}

export interface PricingRuleEditorProps {
  ruleId: string;
  rule: PricingRule | null;
  currency: string;
}

export interface PricingRuleStepProps {
  stepNumber: number;
  control: Control<PricingRuleFormValues>;
  currency: string;
}

export type PricingRuleNumberFieldName = {
  [Name in FieldPath<PricingRuleFormValues>]: Name extends keyof PricingRuleFormValues
    ? number | null extends PricingRuleFormValues[Name]
      ? Name
      : never
    : never;
}[FieldPath<PricingRuleFormValues>];

export interface PricingRuleNumberFieldProps {
  control: Control<PricingRuleFormValues>;
  name: PricingRuleNumberFieldName;
  label: string;
  placeholder?: string;
  allowsNegative?: boolean;
}

export interface LabelledControlProps {
  label: string;
  children: ReactNode;
}

export interface IntakeCollectionFieldProps {
  label: string;
  value: string | null;
  disabled: boolean;
  onPress: () => void;
  onAddCollection?: () => void;
}

export interface OptionPickerChipProps {
  label: string;
  options: { value: string; label: string }[];
  allValue: string;
  selected: string;
  onSelect: (value: string) => void;
  searchPlaceholder?: string;
}

export interface OptionPickerFieldProps {
  label: string;
  options: OptionItem[];
  selected: string[];
  placeholder: string;
  onSelect: (value: string) => void;
  hint?: string;
  searchPlaceholder?: string;
  staysOpenOnSelect?: boolean;
}

export interface CommaListFieldProps {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder: string;
  hint: string;
}

export interface PricingInputExtraOption {
  option: OptionItem;
  isSelected: boolean;
  onSelect: () => void;
}

export interface PricingInputFieldProps {
  label: string;
  value: PricingInput | null;
  onChange: (value: PricingInput | null) => void;
  currency: string;
  noneLabel?: string;
  hint?: string;
  excluded?: readonly PricingInput[];
  extraOption?: PricingInputExtraOption;
}

export interface PricingRuleTest {
  pipeline: PricingPipeline | null;
  testedRules: readonly PricingRule[];
  fallbackRule: PricingRule | null;
  hasNoCards: boolean;
  isError: boolean;
  isUpdating: boolean;
  retry: () => void;
  selectCard: (scanId: string) => void;
}

export interface PricingRuleTesterProps {
  ruleId: string;
  rule: PricingRule | null;
  isNew: boolean;
}

export interface PricingTestSheetProps {
  visible: boolean;
  isRuleFinished: boolean;
  test: PricingRuleTest;
  viewedRuleId: string;
  onClose: () => void;
}

export interface PricingTestResultProps {
  pipeline: PricingPipeline;
  rules: readonly PricingRule[];
  fallbackRule: PricingRule | null;
  viewedRuleId: string;
  marketplacePricing: MarketplacePricing | null;
}

export interface PricingTestStepRowProps {
  label: string;
  value: string;
  isTotal?: boolean;
}

export interface PricingTestCardRowProps {
  card: PricingTestCard;
  onSelect: () => void;
}

export interface PricingAttentionSectionProps {
  view: PricingAttentionView;
}

export interface PricingReviewLinkProps {
  views: readonly PriceReviewView[];
  counts: PriceReviewCounts;
}

export type PriceReviewView = (typeof PRICE_REVIEW_VIEWS)[number];

export type PriceReviewCounts = Partial<Record<PriceReviewView, number>>;

export interface PriceReviewWork {
  views: PriceReviewView[];
  counts: PriceReviewCounts;
  isLoading: boolean;
}

export interface PricingAttentionRowProps {
  entry: PricingAttentionEntry;
  view: PricingAttentionView;
  reason: string;
  isResolving: boolean;
  onApprove: () => void;
  onKeep: () => void;
}

export interface MarketplacePricingFieldsProps extends BusinessSettingsFormProps {
  marketplaceKey: MarketplaceKey;
  marketplaceName: string;
  updatesPricesAutomatically: boolean;
}

export interface PriceWarningSettingsFieldsProps extends BusinessSettingsFormProps {
  canHoldPrices: boolean;
}

export interface SetPricesSelection {
  scanIds: string[];
  onFinished: () => void;
}

export interface SetPricesOptions<Request> {
  setPrices: (request: Request) => Promise<CardPricesUpdateResult>;
  successMessage: (updatedCount: number) => string;
  onDone: () => void;
}

export interface SetPricesFormErrorProps {
  error: Error | null;
}

export interface SetPricesFormProps {
  scanIds: string[];
  header: ReactNode;
  onDone: () => void;
}

export interface RepricePreviewProps {
  scope: RepriceScope;
  header?: ReactNode;
  onDone: () => void;
}

export interface ListSellPrices {
  sellPriceOf: (scanId: string) => number | null | undefined;
}

export interface BusinessSettingsFormProps {
  control: Control<BusinessSettingsDraftValues>;
  disabled: boolean;
}

export interface CardPricingSectionProps {
  pricing: CardPricing | undefined;
  isLoading: boolean;
  isLoadError: boolean;
  onRetryLoad: () => void;
  costField: ReactNode;
  canEditSellRule: boolean;
  onEditSellRule: () => void;
}

export interface CardSellPriceSheetProps {
  visible: boolean;
  pricing: CardPricing;
  onClose: () => void;
}

export interface ScanBuySheetProps {
  visible: boolean;
  buy: IntakeLot | null;
  onClose: () => void;
  onShowTips: () => void;
}

export type BusinessTipsTopic = (typeof BUSINESS_TIPS_TOPICS)[number];

export interface BusinessTip {
  key: string;
  icon: IconName;
}

export interface BusinessTipsSheetProps {
  topic: BusinessTipsTopic;
  visible: boolean;
  onClose: () => void;
}

export interface BusinessTipsButtonProps {
  onPress: () => void;
}

export interface BusinessTipsState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

export interface BusinessDetailSkeletonProps {
  pillCount: number;
  statTileCount: number;
  hasStatHeading?: boolean;
  children?: ReactNode;
  hasCompactStats?: boolean;
}

export type PricingSettingsTab = (typeof PRICING_SETTINGS_TABS)[number];

export interface PricingSettingsPageProps {
  title: string;
  initialTab?: PricingSettingsTab;
}


export interface PickAssignmentSectionProps {
  order: FulfilmentOrder;
  canFulfilOrders: boolean;
}

export interface MarketplacePriceUpdateRowProps {
  update: MarketplacePriceUpdate;
  currency: string;
}

export interface PriceUpdatesQueryState {
  isAvailable: boolean;
  data: MarketplacePriceUpdates | undefined;
}

export interface BusinessSalesChannelMixProps {
  channels: BusinessOverviewSalesChannel[];
}

export interface AccuracyVerdictButtonProps {
  label: string;
  icon: IconName;
  isWrongVerdict: boolean;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}

export interface AutoRepriceAlertState {
  alert: AutoRepriceRun | null;
  isMarkingSeen: boolean;
  markSeen: (run: AutoRepriceRun) => void;
}

export interface PriceWarningRowProps {
  warning: PriceWarning;
  isReviewing: boolean;
  onMarkReviewed: (() => void) | null;
}

export interface PriceChangeRowProps {
  change: CardSellPriceChange;
}

export interface ListedCardRowProps {
  card: ListedCard;
  currency: string;
}

export type ListedCardsFilterSheet = "marketplace" | "collection" | "sort";

export interface MarkReadyToListState {
  canMarkAll: boolean;
  isMarking: boolean;
  markAll: (scope: ReadyToListScope) => void;
}
