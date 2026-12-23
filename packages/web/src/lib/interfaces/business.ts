import type { ValueChange } from "@magic-vault/shared";
import type {
  AutoRepriceRun,
  BusinessOverviewSalesChannel,
  PriceWarning,
  SalesChannel,
  SoldSalesChannel,
} from "@magic-vault/shared";
import type { CollectionCardReference, SelectToggleOptions } from "@/lib/interfaces/cards";
import type { ICON_BADGE_TONE_CLASS } from "@/lib/constants/ui";
import type {
  BUSINESS_MOBILE_PAGE_VIEWS,
  BUSINESS_OVERVIEW_VIEWS,
  BUSINESS_PAGE_VIEWS,
  BUSINESS_SALES_METRICS,
  BUSINESS_SECTION_VIEWS,
  PICK_IMPORT_CREATE_MODES,
  PICK_IMPORT_STEPS,
  BUSINESS_PRICING_TABS,
  SET_PRICES_TABS,
} from "@/lib/constants/business";
import type { CardListFile } from "@/lib/interfaces/card-list-import";
import type { UseCsvImportResult } from "@/lib/interfaces/csv-import";
import type { ClientPagination } from "@/lib/interfaces/pagination";
import type { PickImportFormValues } from "@/schemas/business.schema";
import type { PricingRuleFormValues } from "@/schemas/pricing-rule-form.schema";
import type {
  BusinessOverview,
  BusinessSettingsDraftValues,
  AccuracyCheckStatus,
  FulfilmentOrder,
  FulfilmentOrderDetail,
  FulfilmentOrderStatus,
  IntakeLot,
  IntakeLotCard,
  IntakeLotStatus,
  SaleRow,
  SalesReport,
  ComposedCsvOrder,
  CsvOrderImportResult,
  CsvImportComposition,
  CardSellPriceChange,
  CardPricing,
  CardSellRule,
  PricingInput,
  PricingRule,
  RepriceScope,
  OrderLineInput,
  OrderSource,
  PackingSlipData,
  PickWalkEntry,
  PickWalkStop,
  StatsRange,
  StatsReport,
  MarketplacePriceUpdate,
} from "@magic-vault/shared";
import type { Icon } from "@tabler/icons-react";
import type { ComponentProps, ComponentType, ReactNode } from "react";
import type { Control, FieldPath } from "react-hook-form";

export type BusinessStatus =
  | IntakeLotStatus
  | FulfilmentOrderStatus
  | AccuracyCheckStatus;

export type BusinessBadgeVariant =
  | "success"
  | "secondary"
  | "outline"
  | "info"
  | "destructive";

export interface NumberInputProps extends Omit<
  ComponentProps<"input">,
  "value" | "onChange" | "type"
> {
  value: number | null | undefined;
  onChange: (value: number) => void;
}

export interface BuylistSettingsProps {
  control: Control<BusinessSettingsDraftValues>;
  disabled: boolean;
}

export interface BusinessPermissionsSettingsProps {
  control: Control<BusinessSettingsDraftValues>;
  disabled: boolean;
}

export interface StatusBadgeProps {
  status: BusinessStatus;
}

export interface IntakeLotListProps {
  lots: IntakeLot[];
  pagination: ClientPagination<IntakeLot>;
  selectedGuid: string | undefined;
  isLoading: boolean;
  onSelect: (guid: string) => void;
  search?: string;
  isFiltered?: boolean;
}

export interface BuyStartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultCollectionGuid?: string;
  opensScannerAfterStart?: boolean;
}

export interface OpenBuyState {
  openBuy: IntakeLot | null;
  acceptingBuy: IntakeLot | null;
  hasLoaded: boolean;
  canStartBuy: boolean;
}

export type ScannerBuyDialog =
  | { kind: "finish"; lot: IntakeLot }
  | { kind: "cancel"; lot: IntakeLot }
  | { kind: "remove"; lot: IntakeLot; scanIds: string[] }
  | { kind: "transfer"; lot: IntakeLot }
  | { kind: "start" };

export interface ScannerBuyStartBarProps {
  onStart: () => void;
}

export interface ScannerBuyFinished {
  guid: string;
  collectionGuid: string | undefined;
}

export interface ScannerBuyState extends OpenBuyState {
  collectionGuid: string | undefined;
  lot: IntakeLot | null;
  belowMinimumScanIds: string[];
  finishedBuyGuid: string | null;
  markFinished: (guid: string) => void;
  dismissFinished: () => void;
  dialog: ScannerBuyDialog | null;
  setDialog: (dialog: ScannerBuyDialog | null) => void;
}

export interface ScannerBuyOverviewProps {
  state: ScannerBuyState;
  editsOffers: boolean;
  onOpenDialog: (dialog: ScannerBuyDialog) => void;
  headingLevel?: "h2" | "h3";
  headerAction?: ReactNode;
}

export interface ScannerBuyRecentCardsProps {
  lot: IntakeLot;
  editsOffers: boolean;
}

export interface ScannerBuyFinishedSummaryProps {
  guid: string;
  onOpenDialog: (dialog: ScannerBuyDialog) => void;
  onDismiss: () => void;
}

export interface ScannerBuyDialogsProps {
  state: ScannerBuyState;
  onFinished?: () => void;
}

export interface MobileScannerBuyTriggerContext {
  openBuy: IntakeLot | null;
  acceptingBuy: IntakeLot | null;
  canStartBuy: boolean;
  canFinish: boolean;
  openSheet: () => void;
  requestFinish: () => void;
  requestStart: () => void;
}

export interface MobileScanBuyRowProps {
  collectionGuid: string;
  isRunning: boolean;
  isRemoveModeActive: boolean;
}

export interface MobileScannerBuyProps {
  collectionGuid: string | undefined;
  renderTrigger: (context: MobileScannerBuyTriggerContext) => ReactNode;
}

export interface BuyStartMemory {
  collectionGuid: string;
  storageLocationGuid: string;
}

export interface IntakeLotDetailProps {
  guid: string;
  onDeleted: () => void;
  onOpenCard: (scanId: string, review: boolean) => void;
  onOpenReviewGrid: () => void;
}

export interface IntakeOfferEditorProps {
  card: IntakeLotCard;
}

export interface IntakeOfferChange {
  card: IntakeLotCard;
  offer: number | null;
}

export type IntakeCardAmountMode = "editOffer" | "showOffer" | "showCost" | "none";

export interface IntakeOfferInlineFormProps {
  card: IntakeLotCard;
  buylistOffer: number | null;
  onCancel: () => void;
  onSave: (offer: number | null) => void;
}

export interface MobileIntakeCardRowProps {
  card: IntakeLotCard;
  amountMode: IntakeCardAmountMode;
  showsMarket: boolean;
  buylistOffer: number | null;
  isEditing: boolean;
  isSelecting: boolean;
  isChecked: boolean;
  onOpen: () => void;
  onToggleChecked: () => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveOffer: (offer: number | null) => void;
}

export interface IntakeOfferFiguresProps {
  lot: IntakeLot;
  showsMoney: boolean;
  isLive: boolean;
}

export interface IntakeStatusBadgeProps {
  status: IntakeLot["status"];
}

export interface MobileScanBuyChipProps {
  collectionGuid: string;
  isRemoveModeActive: boolean;
}

export interface BuyFinishDialogProps {
  lot: IntakeLot;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFinished: () => void;
  onAcceptStarted?: () => void;
}

export interface BuyPerformanceSectionProps {
  lot: IntakeLot;
}

export interface SalesReportFilters {
  from: string;
  to: string;
  buyGuid: string | null;
  search: string;
}

export interface SalesReportListProps {
  report: SalesReport;
  showsCosts: boolean;
}

export interface SalesReportBodyProps {
  filters: SalesReportFilters;
}

export interface SaleMoneyProps {
  value: number | null;
  currency: string;
}

export interface SaleRowProps {
  sale: SaleRow;
}

export interface IntakeTransferDialogProps {
  lot: IntakeLot;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface IntakeCancelDialogProps {
  lot: IntakeLot;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface OrderListContextMenuProps {
  order: FulfilmentOrder;
  children: ReactNode;
}

export interface OrderListProps {
  orders: FulfilmentOrder[];
  pagination: ClientPagination<FulfilmentOrder>;
  selectedGuid: string | undefined;
  isLoading: boolean;
  onSelect: (guid: string) => void;
  checkedOrderGuids?: ReadonlySet<string>;
  onToggleOrderChecked?: (guid: string, options: SelectToggleOptions) => void;
  search?: string;
  isFiltered?: boolean;
}

export interface OrderBulkAssignButtonProps {
  openOrders: FulfilmentOrder[];
  onAssigned: () => void;
}

export interface OrderSelectionBarProps {
  checkedOrders: FulfilmentOrder[];
  onClear: () => void;
  onOrdersDeleted: (orderGuids: string[]) => void;
  className?: string;
}

export interface OrderEditDialogProps {
  order: FulfilmentOrderDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface OrderDetailProps {
  guid: string;
  onDeleted: () => void;
}

export interface OrderLineCardsProps {
  order: FulfilmentOrderDetail;
  pickedScanIds: ReadonlySet<string>;
  canAct: boolean;
  onFindSubstitute: (lineIndex: number) => void;
  onRemoveLine: (lineIndex: number) => void;
}

export interface OrderBinsDialogProps {
  order: FulfilmentOrderDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface PickWalkNextUpProps {
  entry: PickWalkEntry;
  showOrderName: boolean;
  canPick: boolean;
  isReleasing?: boolean;
  onPicked: () => void;
  onMissing: () => void;
  onExpand?: () => void;
  onCollapse?: () => void;
}

export interface PickWalkStopListProps {
  entries: PickWalkEntry[];
  pickedScanIds: ReadonlySet<string>;
  canPick: boolean;
  showOrderName: boolean;
  headingLevel?: "h2" | "h3";
  onToggle: (scanId: string, isPicked: boolean) => void;
  onMissing?: (scanId: string) => void;
  onSorterPick?: (stop: PickWalkStop) => void;
  onOpenBox?: (stop: PickWalkStop) => void;
}

export interface OrderSubstituteDialogProps {
  order: FulfilmentOrderDetail;
  lineIndex: number | null;
  onOpenChange: (open: boolean) => void;
}

export interface OrderPickProgress {
  pickedScanIds: ReadonlySet<string>;
  changePicked: (scanIds: string[], isPicked: boolean) => void;
}

export interface OrderPhonePickDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderGuids: string[];
}

export interface PickReservationPromptProps {
  requestGuids: string[];
  onClose: () => void;
}

export interface OrderBatchPickProps {
  orderGuids: string[];
}

export type BatchPickView = "list" | "pick" | "focus" | "box" | "sort";

export type PickWalkWorkspaceView = BatchPickView | "lines";

export interface PickWalkWorkspaceLinesView {
  label: string;
  content: ReactNode;
}

export interface PickWalkWorkspaceProps {
  orders: FulfilmentOrderDetail[];
  pickedScanIds: ReadonlySet<string>;
  onPickedChange: (scanIds: string[], isPicked: boolean) => void;
  canPick: boolean;
  completedCount: number;
  completeLabel?: string;
  isCompleting: boolean;
  onComplete: () => void;
  headingLevel?: "h2" | "h3";
  isProgressSticky?: boolean;
  linesView?: PickWalkWorkspaceLinesView;
  showsCompleteBelowCards?: boolean;
}

export interface PickFocusViewProps {
  entries: PickWalkEntry[];
  pickedScanIds: ReadonlySet<string>;
  complete: boolean;
  showOrderName: boolean;
  canPick: boolean;
  isReleasing: boolean;
  onPick: (scanId: string) => void;
  onUnpick: (scanId: string) => void;
  onMissing: (entry: PickWalkEntry) => void;
  onComplete: () => void;
  completedCount: number;
  completeLabel?: string;
  onClose?: () => void;
}

export interface PickContainerViewProps {
  stops: PickWalkStop[];
  initialStopKey?: string | null;
  pickedScanIds: ReadonlySet<string>;
  canPick: boolean;
  onToggle: (scanId: string, isPicked: boolean) => void;
  onSorterPick?: (stop: PickWalkStop) => void;
  onClose: () => void;
}

export interface PickSorterPickDialogProps {
  stop: PickWalkStop | null;
  orders: FulfilmentOrderDetail[];
  onOpenChange: (open: boolean) => void;
}

export interface PickSortGroup {
  key: string;
  orderGuid: string;
  orderName: string;
  orderRef: string | null;
  binNumber: number | null;
  picked: PickWalkEntry[];
  total: number;
}

export interface PickSortViewProps {
  groups: PickSortGroup[];
  canPick: boolean;
  onUnpick: (scanId: string) => void;
}

export interface PackingSlipProps {
  slip: PackingSlipData;
  shopName: string;
  showsPrices: boolean;
  showsImages: boolean;
  logoUrl: string | null;
}

export interface OrderRefLabelProps {
  orderRef: string | null;
  binNumber: number | null;
}

export interface PriceChangePriceCellProps {
  price: number | null;
  currency: string;
}

export interface PriceChangeAmountCellProps {
  change: Pick<CardSellPriceChange, "previousPrice" | "nextPrice" | "currency">;
}

export interface PriceWarningSettingsFieldsProps {
  control: Control<BusinessSettingsDraftValues>;
  disabled: boolean;
}

export interface PriceWarningReportProps {
  onShowAllChanges: (() => void) | null;
}

export interface PriceWarningsCalloutProps {
  onShowCards: () => void;
}

export interface PriceWarningListProps {
  entries: PriceWarning[];
  isReviewing: boolean;
  onOpenCard: (card: CollectionCardReference) => void;
  onMarkReviewed: ((warning: PriceWarning) => void) | null;
}

export interface PriceWarningSellPriceProps {
  warning: PriceWarning;
}

export interface PriceChangeMobileListProps {
  entries: CardSellPriceChange[];
  reasonOf: (change: CardSellPriceChange) => string;
  onOpenCard: (card: CollectionCardReference) => void;
}

export interface PriceChangeDelta {
  amount: number;
  ratio: number | null;
}

export interface StaffReportViewProps {
  range: StatsRange;
  onRangeChange: (range: StatsRange) => void;
}

export interface AccuracyReportViewProps {
  collectionGuid: string | null;
  checkGuid: string | null;
  onCollectionChange: (guid: string) => void;
  onCheckChange: (guid: string | null) => void;
}

export interface StartCheckDialogProps {
  collectionGuid: string;
  collectionName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStarted: (guid: string) => void;
}

export interface SpotCheckRunnerProps {
  guid: string;
  onClose: () => void;
}

export type BusinessView = (typeof BUSINESS_SECTION_VIEWS)[number];

export type BusinessOverviewView = (typeof BUSINESS_OVERVIEW_VIEWS)[number];

export type BusinessPageView = (typeof BUSINESS_PAGE_VIEWS)[number];
export type BusinessMobilePageView = (typeof BUSINESS_MOBILE_PAGE_VIEWS)[number];

export interface BusinessMobileSectionTabsProps {
  view: BusinessMobilePageView;
}

export interface BusinessPageHeaderProps {
  view: BusinessPageView;
  description: string;
  actions?: ReactNode;
  children?: ReactNode;
}
export type BusinessSalesMetric = (typeof BUSINESS_SALES_METRICS)[number];

export interface CardBulkSellMenuProps {
  scanIds: string[];
  buttonClassName?: string;
  onMarkReadyToList?: () => void;
}

export interface ManapoolOrderImportButtonProps {
  isCompact: boolean;
  buttonClassName?: string;
}

export interface SetPricesActionProps {
  scanIds: string[];
  buttonClassName?: string;
}

export interface SetPricesDialogProps {
  scanIds: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tabs: readonly SetPricesTab[];
  initialTab?: SetPricesTab;
  sellRule?: CardSellRule;
}

export interface SetPricesFormsProps {
  scanIds: string[];
  tabs: readonly SetPricesTab[];
  initialTab?: SetPricesTab;
  sellRule?: CardSellRule;
  onDone: () => void;
}

export type SetPricesTab = (typeof SET_PRICES_TABS)[number];

export interface SetPricesTabFormProps {
  scanIds: string[];
  sellRule?: CardSellRule;
  onDone: () => void;
}

export interface CardPricingPanelProps {
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  children: ReactNode;
}

export interface CardPricingBlockProps {
  pricing: CardPricing;
  cost: number | null;
  costError?: string;
  onCostChange: (cost: number) => void;
}

export interface BusinessStatusFilterProps<T extends string> {
  statuses: readonly T[];
  value: T | null;
  onChange: (value: T | null) => void;
  labelOf: (status: T) => string;
}

export interface BusinessListFiltersProps {
  search: ReactNode;
  filter: ReactNode;
}

export interface BusinessOverviewBodyProps {
  overview: BusinessOverview;
}

export interface BusinessOverviewOpenWorkProps {
  overview: BusinessOverview;
}

export interface BusinessOverviewSetupProps {
  listingReadiness: BusinessOverview["listingReadiness"];
}

export interface BusinessSalesChartProps {
  sales: BusinessOverview["sales"];
}

export interface BusinessInventoryValueChartProps {
  report: StatsReport;
}

export interface BusinessOverviewRowProps {
  to: string;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  tone?: keyof typeof ICON_BADGE_TONE_CLASS;
}

export interface IntakeCardDetailProps {
  lot: IntakeLot;
  scanId: string;
  reviewMode: boolean;
  onNavigate: (scanId: string) => void;
  onShowReviewGrid: () => void;
  onClose: () => void;
}

export type PickImportStep = (typeof PICK_IMPORT_STEPS)[number];
export type PickImportCreateMode = (typeof PICK_IMPORT_CREATE_MODES)[number];

export interface PickImportRequestOptions {
  orders: ComposedCsvOrder[];
  composition: CsvImportComposition;
  createMode: PickImportCreateMode;
  pickName: string;
  source: OrderSource;
  fallbackName: (index: number) => string;
  batchName: (count: number) => string;
}

export interface PickImportStepsProps {
  steps: PickImportStep[];
  current: PickImportStep;
}

export interface PickImportSourceProps {
  control: Control<PickImportFormValues>;
  onFileRead: (file: CardListFile) => void;
  summary: ReactNode;
}

export interface PickImportColumnsProps {
  csvImport: UseCsvImportResult;
}

export interface PickImportReviewProps {
  control: Control<PickImportFormValues>;
  csvImport: UseCsvImportResult;
  composed: CsvOrderImportResult | null;
  orders: ComposedCsvOrder[];
  plainListLines: OrderLineInput[];
}

export interface PickImportOrderRowProps {
  control: Control<PickImportFormValues>;
  order: ComposedCsvOrder;
  index: number;
  isNameEditable: boolean;
}

export interface PickImportChoiceOption<T extends string> {
  value: T;
  label: string;
  description: string;
  disabled?: boolean;
}

export interface PickImportChoiceProps<T extends string> {
  legend: string;
  value: T;
  onChange: (value: T) => void;
  options: PickImportChoiceOption<T>[];
}

export interface PricingRulesSettingsProps {
  control: Control<BusinessSettingsDraftValues>;
  disabled: boolean;
  hasUnsavedChanges: boolean;
}

export interface PricingRuleSummaryProps {
  rule: PricingRule;
  className?: string;
}

export interface PricingRuleTemplate {
  key: string;
  icon: Icon;
  values: Partial<PricingRuleFormValues>;
}

export type BusinessPricingTab = (typeof BUSINESS_PRICING_TABS)[number];

export interface PricingRuleNumberFieldProps {
  control: Control<PricingRuleFormValues>;
  name: FieldPath<PricingRuleFormValues>;
  label: string;
  step: number;
  placeholder?: string;
  allowsNegative?: boolean;
}

export interface PricingRuleStepProps {
  number: number;
  title: string;
  description: string;
  dataTour?: string;
  children: ReactNode;
}

export interface PricingInputSelectExtraOption {
  label: string;
  help: string;
  isSelected: boolean;
  onSelect: () => void;
}

export interface PricingInputSelectProps {
  id: string;
  value: PricingInput | null;
  onChange: (value: PricingInput | null) => void;
  currency: string;
  noneLabel?: string;
  excluded?: PricingInput[];
  extraOption?: PricingInputSelectExtraOption;
  "aria-describedby"?: string;
}

export interface PricingRuleFormSectionProps {
  control: Control<PricingRuleFormValues>;
  currency: string;
  stepNumber: number;
}

export interface PricingRuleEditorProps {
  ruleId: string;
  rule: PricingRule | null;
  currency: string;
}

export interface CommaListInputProps {
  id: string;
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  placeholder?: string;
  "aria-describedby"?: string;
}

export interface RepricePreviewProps {
  scope: RepriceScope;
  onDone: () => void;
}

export interface RepriceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scope: RepriceScope;
}

export interface PickAssignmentBarProps {
  order: FulfilmentOrder;
}

export interface AssignedToMeToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export interface MarketplacePriceUpdateRowProps {
  update: MarketplacePriceUpdate;
  currency: string;
}

export interface FleetHealthPanelProps {
  showsDevices: boolean;
}

export interface SalesChannelDotProps {
  channel: SoldSalesChannel | null;
  className?: string;
}

export interface SalesChannelSelectProps {
  id: string;
  value: SalesChannel | null;
  onChange: (value: SalesChannel | null) => void;
  isInvalid?: boolean;
  describedBy?: string;
}

export interface BusinessSalesChannelMixProps {
  channels: BusinessOverviewSalesChannel[];
}

export interface ListSellPrices {
  showsSellPrices: boolean;
  sellPriceOf: (scanId: string) => number | null | undefined;
}

export interface ListSellPriceProps {
  sellPrice: number | null | undefined;
}

export type BusinessActionRefresh = "orders" | "intake" | "pricing" | "accuracy" | "cards";

export interface BusinessActionOptions {
  refreshes?: readonly BusinessActionRefresh[];
}

export interface AutoRepriceAlertState {
  alert: AutoRepriceRun | null;
  isMarkingSeen: boolean;
  markSeen: (run: AutoRepriceRun) => void;
}

export interface AutoRepriceAlertTraySectionProps {
  autoRepriceAlert: AutoRepriceAlertState;
  onNavigate: () => void;
}

export interface MarketplacePriceChangeArrowProps {
  direction: ValueChange["direction"];
}
