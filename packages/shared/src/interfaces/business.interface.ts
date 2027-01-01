import type { BusinessOverviewSalesChannel, SalesChannel, SoldSalesChannel } from "./sales-channels.interface";
import type {
  BUY_SOURCE_TYPES,
  CARD_COST_MODES,
  SALE_CHANNELS,
  SELL_PRICE_MODES,
} from "../constants/business.constant";
import type { BulkJob } from "./bulk-jobs.interface";
import type { MarketplaceKey } from "./marketplaces.interface";
import type { MarketplacePricing } from "./marketplace-pricing.interface";
import type { PriceWarningSettings } from "./price-warnings.interface";
import type { PricingRule } from "./pricing-rules.interface";
import type {
  ORDER_BULK_ACTIONS,
  ORDER_SUBSTITUTE_DIFFERENCES,
  PICK_ASSIGNMENT_STATES,
} from "../constants/business.constant";
import type {
  ACTIVITY_ACTIONS,
  BUSINESS_BASIC_PERMISSION_KEYS,
  BUSINESS_PERMISSION_KEYS,
  BUSINESS_STAGES,
  CARD_PRICE_CHANGE_SOURCES,
  DEVICE_ALERT_TYPES,
} from "../constants/business.constant";
import type { PlayingCard, PlayingCardWithDistance } from "./card.interface";
import type { CardCondition, CardmarketCondition } from "./card-condition.interface";
import type { PickList } from "./pick-list.interface";
import type { PagedList } from "./result.interface";
import type { PriceSource } from "./price-source.interface";
import type { StatsRange } from "./stats.interface";

export interface BuylistTier {
  minPrice: number;
  percent: number;
}

export interface BuylistConfig {
  minCardValue: number;
  tiers: BuylistTier[];
  bulkThreshold: number;
  bulkOffer: number;
  creditBonusPercent: number;
}

export type BusinessPermissionKey = (typeof BUSINESS_PERMISSION_KEYS)[number];

export type BasicBusinessPermissionKey = (typeof BUSINESS_BASIC_PERMISSION_KEYS)[number];

export type BusinessPermissions = Record<BusinessPermissionKey, boolean>;

export interface BusinessPermissionGroup {
  stage: BusinessStage;
  permissions: readonly BusinessPermissionKey[];
}

export interface SellPriceConfig {
  rules: PricingRule[];
  fallbackRule: PricingRule;
  autoRepriceAfterPriceSync: boolean;
  priceWarnings: PriceWarningSettings;
  marketplaces: MarketplacePricing;
  rulesUpdatedAt: string | null;
  lastRepricedAt: string | null;
  lastAutoReprice: AutoRepriceRun | null;
}

export type AutoRepriceAlertSeenInput = Pick<AutoRepriceRun, "repricedAt">;

export interface AutoRepriceRun {
  repricedAt: string;
  changedCount: number;
}

export interface BusinessSettings {
  buylist: BuylistConfig;
  sell: SellPriceConfig;
  permissions: BusinessPermissions;
}

export type SellPriceConfigUpdate = Omit<SellPriceConfig, "rulesUpdatedAt" | "lastRepricedAt" | "lastAutoReprice">;

export interface BusinessSettingsUpdate {
  buylist: BuylistConfig;
  sell: SellPriceConfigUpdate;
  permissions: BusinessPermissions;
}

export interface BusinessAccess {
  isLocked: boolean;
  canManageSettings: boolean;
  canViewCosts: boolean;
  canAcceptIntake: boolean;
  canFulfilOrders: boolean;
  canViewActivity: boolean;
  canOpenIntakes: boolean;
  canEditCosts: boolean;
  canCancelIntakes: boolean;
  canSetSellPrices: boolean;
  canManagePricing: boolean;
  canViewPriceReviews: boolean;
  canManageListings: boolean;
  canManageCatalogs: boolean;
  canCompletePicks: boolean;
  canCancelPicks: boolean;
  canAssignPicks: boolean;
  canManageReservations: boolean;
  canViewSales: boolean;
  canRunSpotChecks: boolean;
  priceSource: PriceSource;
}

export interface BusinessSettingsResponse {
  settings: BusinessSettings;
  access: BusinessAccess;
}

export type IntakeLotStatus = "open" | "accepted" | "cancelled";

export type IntakePayoutMethod = "cash" | "credit";

export type BuySourceType = (typeof BUY_SOURCE_TYPES)[number];

export interface IntakeLot {
  sourceType: BuySourceType;
  destinationLocationGuid: string | null;
  destinationLocationName: string | null;
  guid: string;
  customerName: string;
  customerContact: string | null;
  notes: string | null;
  status: IntakeLotStatus;
  payoutMethod: IntakePayoutMethod | null;
  collectionGuid: string;
  collectionName: string;
  collectionGameGuid: string | null;
  collectionGameName: string | null;
  collectionDeleted: boolean;
  ownsCollection: boolean;
  cardCount: number;
  marketTotal: number | null;
  cashOffer: number | null;
  creditOffer: number | null;
  paidTotal: number | null;
  createdAt: string;
  acceptedAt: string | null;
  closedAt: string | null;
  createdByName: string | null;
  closedByName: string | null;
  bulkJob?: BulkJob;
}

export interface IntakeLotCard {
  scanId: string;
  card: PlayingCardWithDistance;
  isFoil: boolean;
  foilType: string | null;
  stamp: string | null;
  condition: CardCondition;
  scannedAt: string;
  marketPrice: number | null;
  offer: number | null;
  hasManualOffer: boolean;
  acquisitionCost: number | null;
  belowMinimum: boolean;
}

export interface IntakeLotDetail extends IntakeLot {
  cardsInSource: number;
  belowMinimumScanIds: string[];
  reopen?: IntakeReopenPreview;
}

export interface IntakeReopenPreview {
  returningCardCount: number;
}

export interface IntakeReopenResult {
  restoredCardCount: number;
}

export interface IntakeCreated {
  guid: string;
  collectionGuid?: string;
}

export type IntakeGoneCardReason = "sold" | "removed" | "collectionDeleted";

export interface IntakeGoneCard {
  key: string;
  reason: IntakeGoneCardReason;
  goneAt: string | null;
  cardId: string;
  gameKey: string | null;
  cardName: string;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  condition: string;
  language: string | null;
  imageUrl: string | null;
  acquisitionCost: number | null;
  costCurrency: string | null;
  salePrice: number | null;
  saleCurrency: string | null;
  soldThrough: SaleChannel | null;
  orderGuid: string | null;
}

export interface IntakeGoneCardPage extends PagedList<IntakeGoneCard> {
  unrecordedCount: number;
}

export interface IntakeReceiptLine {
  key: string;
  name: string;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  condition: string;
  offer: number | null;
  acquisitionCost: number | null;
}

export interface IntakeLotReceipt extends IntakeLotDetail {
  cards: IntakeLotCard[];
  goneCards?: IntakeGoneCard[];
}


export interface IntakeNewCollectionInput {
  gameGuid: string;
  lang: string;
  name?: string | null;
}

export interface IntakeReviewCard {
  scanId: string;
  collectionGuid: string;
  collectionName: string;
  card: PlayingCardWithDistance;
  isFoil: boolean;
  foilType: string | null;
  stamp: string | null;
  condition: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  language: string | null;
  lowConfidenceMatch: boolean;
  hasAlternatives: boolean;
  corrected: boolean;
  reviewed: boolean;
}

export interface IntakeReviewCardPage {
  cards: IntakeReviewCard[];
  total: number;
}

export interface IntakeCardNeighbor {
  scanId: string;
  collectionGuid: string;
}

export interface IntakeCardContext {
  card: IntakeReviewCard;
  index: number;
  total: number;
  previous: IntakeCardNeighbor | null;
  next: IntakeCardNeighbor | null;
}

export interface IntakeLotInput {
  sourceType?: BuySourceType;
  destinationStorageLocationGuid?: string | null;
  collectionGuid?: string | null;
  newCollection?: IntakeNewCollectionInput | null;
  customerName: string;
  customerContact?: string | null;
  notes?: string | null;
}

export interface IntakeAcceptInput {
  payoutMethod: IntakePayoutMethod;
  totalOverride?: number | null;
}

export interface IntakeTransferInput {
  targetCollectionGuid?: string | null;
  newCollectionName?: string | null;
  deleteSource: boolean;
}

export interface IntakeTransferResult {
  moved: number;
  collectionGuid: string;
  sourceDeleted: boolean;
}

export interface IntakeCancelInput {
  removeCards: boolean;
}

export type OrderSource = "tcgplayer" | "shopify" | "generic" | "manapool";

export type FulfilmentOrderStatus = "open" | "fulfilled" | "cancelled";

export type FulfilmentOrderListFilter = FulfilmentOrderStatus | "ready";

export interface OrderLineInput {
  name: string;
  setCode?: string | null;
  setName?: string | null;
  collectorNumber?: string | null;
  condition?: CardCondition | null;
  cardmarketCondition?: CardmarketCondition | null;
  isFoil?: boolean | null;
  language?: string | null;
  quantity: number;
  unitPrice?: number | null;
  orderRef?: string | null;
  tcgplayerProductId?: number | null;
  tcgplayerSkuId?: number | null;
  cardmarketProductId?: number | null;
}

export interface OrderImport {
  source: OrderSource;
  lines: OrderLineInput[];
  skipped: number;
}

export interface OrderLine extends OrderLineInput {
  allocations: string[];
  picked: string[];
}

export interface OrderFulfilResult {
  sold: number;
  readyForPickup: number;
}

export interface OrderReopenPreview {
  returningCardCount: number;
  isBlockedByMissingCards: boolean;
}

export interface OrderReopenResult {
  restoredCardCount: number;
  removedSaleCount: number;
  unfilledCardCount: number;
}

export interface FulfilmentOrderInput {
  name: string;
  source: OrderSource;
  salesChannel?: SalesChannel | null;
  lines: OrderLineInput[];
}

export interface FulfilmentOrderCreated {
  guid: string | null;
  skippedImportedOrderCount?: number;
}

export interface FulfilmentOrderUpdateInput {
  name: string;
  salesChannel?: SalesChannel | null;
  lines: OrderLineInput[];
  releasedScanIds?: string[];
}

export interface FulfilmentOrder {
  guid: string;
  name: string;
  source: OrderSource;
  salesChannel?: SoldSalesChannel | null;
  status: FulfilmentOrderStatus;
  lineCount: number;
  quantity: number;
  allocated: number;
  picked: number;
  revenue: number | null;
  createdAt: string;
  closedAt: string | null;
  createdByName: string | null;
  assignedToUserId?: string | null;
  assignedToName?: string | null;
}

export type PickAssignmentState = (typeof PICK_ASSIGNMENT_STATES)[number];

export interface PickAssignee {
  userId: string;
  name: string;
}

export interface OrderAssigneeInput {
  userId: string | null;
}

export interface OrderBulkAssigneeInput extends OrderAssigneeInput {
  orderGuids: string[];
}

export interface PullSheetEntry {
  scanId: string;
  lineIndex: number;
  card: PlayingCard;
  isFoil: boolean;
  condition: CardCondition;
  language?: string | null;
  collectionGuid: string;
  collectionName: string;
  binNumber: number | null;
  locationName: string | null;
  locationPosition: number | null;
  locationGuid: string | null;
  locationBatchSize?: number | null;
  picked: boolean;
  orderRef: string | null;
  gameKey: string | null;
}

export interface OrderPickedInput {
  scanIds: string[];
  isPicked: boolean;
}

export interface OrderPickedChange {
  orderGuid: string;
  scanIds: string[];
}

export interface OrderPickedBatchInput {
  changes: OrderPickedChange[];
  isPicked: boolean;
}

export interface OrdersChangedEvent {
  onlyPickProgress?: boolean;
}

export interface OrderPickLinkTarget {
  orderGuids: string[];
  orgId: string | null;
}

export interface PickWalkEntry extends PullSheetEntry {
  orderGuid: string;
  orderName: string;
  orderBin: number | null;
}

export interface PickWalkStop {
  stopKey: string;
  locationName: string | null;
  locationGuid: string | null;
  collectionName: string;
  binNumber: number | null;
  entries: PickWalkEntry[];
}

export type OrderBins = Record<string, number>;

export interface FulfilmentOrderDetail extends FulfilmentOrder {
  lines: OrderLine[];
  pullSheet: PullSheetEntry[];
  reservationHeldScanIds?: string[];
  reservationRequestGuids?: string[];
  orderBins: OrderBins;
  binCount: number;
  reopen?: OrderReopenPreview;
}

export interface OrderBinsInput {
  orderBins: OrderBins;
}

export type OrderBinsError = "duplicate" | "outOfRange" | "catchAll";

export interface PickOrderGroup {
  orderRef: string | null;
  binNumber: number | null;
  lineIndexes: number[];
  entries: PullSheetEntry[];
  quantity: number;
  allocated: number;
}

export interface OrderSortPreset {
  guid: string;
  name: string;
  gameKey: string;
}

export interface OrderSortPresetBin {
  binNumber: number;
  isCatchAll: boolean;
  pickList: PickList | null;
}

export interface OrderSortPresetResult {
  presets: OrderSortPreset[];
}

export interface SortPresetRunInput {
  orderGuids: string[];
  deviceGuid?: string;
  previousPresetGuid?: string;
}

export interface SortPresetCandidate {
  guid: string;
  name: string;
  gameKey: string;
  createdAt: string;
}

export interface PreviousSortPresetsResult {
  presets: SortPresetCandidate[];
}

export interface SorterPickRunInput {
  orderGuids: string[];
  locationGuid: string;
  deviceGuid?: string;
}

export interface SorterPickReleaseInput {
  orderGuid: string;
  scanId: string;
}

export interface SorterPickReleaseResult {
  released: boolean;
  unfiled: boolean;
}

export interface SorterPickApplyInput {
  orderGuids: string[];
  locationGuid: string;
  presetGuids: string[];
}

export interface SorterPickApplyResult {
  pickedByOrder: Record<string, string[]>;
}

export interface SorterPickCleanupResult {
  removed: number;
}

export interface OrderFulfilInput {
  scanIds: string[];
}

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

export interface ActivityEntry {
  guid: string;
  action: ActivityAction;
  userId: string | null;
  userName: string | null;
  summary: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface ActivityPage {
  entries: ActivityEntry[];
  total: number;
  page: number;
  pageSize: number;
}

export type CardPriceChangeSource = (typeof CARD_PRICE_CHANGE_SOURCES)[number];

export interface CardSellPriceChange {
  id: number;
  changedAt: string;
  scanId: string | null;
  collectionGuid: string | null;
  cardName: string;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  condition: string | null;
  previousPrice: number | null;
  nextPrice: number | null;
  currency: string;
  source: CardPriceChangeSource;
  ruleId: string | null;
  ruleName: string | null;
  userName: string | null;
}

export interface CardPriceChangePage {
  entries: CardSellPriceChange[];
  total: number;
  page: number;
  pageSize: number;
}

export interface StaffThroughputRow {
  userId: string;
  userName: string;
  scans: number;
  matched: number;
  unmatched: number;
  corrected: number;
  actions: number;
  lastScanAt: string | null;
}

export interface StaffReport {
  range: StatsRange;
  rows: StaffThroughputRow[];
}

export interface InventoryTotals {
  cardCount: number;
  marketValue: number;
  costBasis: number;
  costedCards: number;
  costedMarketValue: number;
}

export interface InventoryCollectionRow extends InventoryTotals {
  guid: string;
  name: string;
}

export interface CollectionCostInput {
  total: number;
  mode: "spread" | "each";
  overwrite: boolean;
}

export interface CollectionCostResult {
  updated: number;
  skipped: number;
}

export interface CardAcquisitionCost {
  cost: number | null;
  currency: string;
}

export interface CardAcquisitionCostInput {
  cost: number | null;
}

export type DeviceAlertType = (typeof DEVICE_ALERT_TYPES)[number];

export interface DeviceAlert {
  guid: string;
  type: DeviceAlertType;
  title: string;
  description: string;
  deviceGuid: string | null;
  deviceName: string | null;
  createdAt: string;
}

export interface DeviceHealth {
  guid: string;
  name: string;
  isConnected: boolean;
  lastSeenAt: string | null;
  cardsSorted: number;
  cardsSinceService: number;
  maintenanceIntervalCards: number | null;
  lastServicedAt: string | null;
  serviceDue: boolean;
  recentAlerts: DeviceAlert[];
}

export interface FleetHealth {
  devices: DeviceHealth[];
  alerts: DeviceAlert[];
}

export interface DeviceMaintenanceInput {
  maintenanceIntervalCards: number | null;
}

export interface SorterAlertWebhookData {
  object: "sorter_alert";
  type: DeviceAlertType;
  title: string;
  description: string;
  sorter: { object: "sorter"; id: string; name: string } | null;
}

export type AccuracyCheckStatus = "open" | "completed";

export type AccuracySampleResult = "correct" | "incorrect";

export interface AccuracyEstimate {
  accuracy: number;
  low: number;
  high: number;
}

export interface AccuracyBatchStats {
  cardCount: number;
  corrected: number;
  lowConfidence: number;
  withAlternatives: number;
  reviewed: number;
  unmatched: number;
}

export interface AccuracyCheck {
  guid: string;
  collectionGuid: string;
  collectionName: string;
  intakeLotGuid: string | null;
  sampleSize: number;
  checked: number;
  incorrect: number;
  status: AccuracyCheckStatus;
  createdAt: string;
  completedAt: string | null;
  createdByName: string | null;
  estimate: AccuracyEstimate | null;
}

export interface AccuracyCheckSample {
  scanId: string;
  result: AccuracySampleResult | null;
  card: PlayingCardWithDistance | null;
  isFoil: boolean;
  condition: CardCondition;
  capturedImageUrl: string | null;
}

export interface AccuracyCheckDetail extends AccuracyCheck {
  samples: AccuracyCheckSample[];
}

export interface AccuracyReport {
  stats: AccuracyBatchStats;
  checks: AccuracyCheck[];
}

export interface AccuracyCheckInput {
  collectionGuid: string;
  intakeLotGuid?: string | null;
  sampleSize: number;
  unreviewedOnly: boolean;
}

export interface AccuracySampleInput {
  scanId: string;
  result: AccuracySampleResult | null;
}

export type OrderBulkAction = (typeof ORDER_BULK_ACTIONS)[number];

export interface OrderBulkActionInput {
  action: OrderBulkAction;
  orderGuids: string[];
}

export interface OrderBulkActionResult {
  updated: number;
  skipped: number;
}

export type OrderSubstituteDifference = (typeof ORDER_SUBSTITUTE_DIFFERENCES)[number];

export interface OrderLineSubstitute {
  entry: PullSheetEntry;
  differences: OrderSubstituteDifference[];
}

export interface OrderLineSubstituteInput {
  lineIndex: number;
  scanId: string;
}

export interface OrderSubstituteCandidate {
  setCode: string | null;
  setName: string | null;
  collectorNumber: string | null;
  condition: CardCondition;
  isFoil: boolean;
  language: string | null;
}

export interface BusinessOverviewIntakeLot {
  guid: string;
  customerName: string;
  cardCount: number;
  createdAt: string;
  bulkJob?: BulkJob;
}

export interface BusinessOverviewPick {
  guid: string;
  name: string;
  quantity: number;
  picked: number;
  createdAt: string;
}

export interface BusinessOverviewReservations {
  readyForPickup: number;
  toPull: number;
  beingPicked: number;
  waiting: number;
}

export interface BusinessOverviewSalesDay {
  day: string;
  cardCount: number;
  revenue: number | null;
}

export interface BusinessOverviewSales {
  cardCount: number;
  total: number | null;
  costOfSold: number | null;
  profit: number | null;
  costedCount: number;
  currency: string;
  history: BusinessOverviewSalesDay[];
}

export interface BusinessOverviewListingCollection {
  guid: string;
  name: string;
  readyCardCount: number;
  notReadyCardCount: number;
  listedCardCount: number;
}

export interface BusinessOverviewListingReadiness {
  readyCardCount: number;
  notReadyCardCount: number;
  collections: BusinessOverviewListingCollection[];
}

export interface MarketplacePriceChange {
  marketplace: MarketplaceKey;
  sentPrice: number | null;
  price: number;
}

export interface MarketplacePriceUpdate {
  collectionGuid: string;
  scanIds: string[];
  name: string;
  setName: string;
  collectorNumber: string;
  imageUrl: string | null;
  condition: CardCondition | null;
  isFoil: boolean;
  foilType: string | null;
  changes: MarketplacePriceChange[];
}

export interface MarketplacePriceUpdateCount {
  marketplace: MarketplaceKey;
  copyCount: number;
}

export interface MarketplacePriceUpdates {
  currency: string;
  counts: MarketplacePriceUpdateCount[];
  updates: MarketplacePriceUpdate[];
  totalUpdateCount: number;
}

export interface BusinessOverviewMarketplaceListings {
  marketplace: MarketplaceKey;
  listedCardCount: number;
  recentlyListedCardCount: number;
}

export interface BusinessOverview {
  intake: {
    openLotCount: number;
    openCardCount: number;
    latestOpenLots: BusinessOverviewIntakeLot[];
  };
  picks: {
    openPickCount: number;
    cardsToPick: number;
    readyToCompleteCount: number;
    latestOpenPicks: BusinessOverviewPick[];
  };
  reservations: BusinessOverviewReservations | null;
  sales: BusinessOverviewSales;
  areSalesHidden?: true;
  marketplaceListings?: BusinessOverviewMarketplaceListings[];
  listingReadiness?: BusinessOverviewListingReadiness;
  salesChannels?: BusinessOverviewSalesChannel[];
  workflow?: BusinessOverviewWorkflow;
}

export interface BusinessOverviewPricingWork {
  noPriceCardCount: number;
  heldPriceCardCount: number;
  priceWarningCardCount: number;
}

export interface BusinessOverviewBought {
  intakeCount: number;
  cardCount: number;
  paidTotal: number | null;
}

export interface BusinessOverviewPreviousSales {
  cardCount: number;
  total: number | null;
  profit: number | null;
}

export interface BusinessOverviewRecentSale {
  guid: string;
  cardName: string;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  condition: string;
  salePrice: number | null;
  currency: string;
  salesChannel: SoldSalesChannel | null;
  soldAt: string;
}

export interface BusinessOverviewWorkflow {
  stockCardCount: number;
  agingCardCount: number;
  pricing: BusinessOverviewPricingWork | null;
  takeDownCardCount: number;
  bought: BusinessOverviewBought;
  previousSales: BusinessOverviewPreviousSales;
  sellThroughPercent: number | null;
  averageDaysToSell: number | null;
  recentSales: BusinessOverviewRecentSale[];
}

export type BusinessStage = (typeof BUSINESS_STAGES)[number];

export type BusinessStageWork = Record<BusinessStage, number>;

export type SellPriceMode = (typeof SELL_PRICE_MODES)[number];

export type CardCostMode = (typeof CARD_COST_MODES)[number];

export interface CardSellRule {
  markupPercent: number | null;
  fixedPrice: number | null;
  fixedCurrency: string | null;
  rulePrice: number | null;
  ruleCurrency: string | null;
}

export interface CardIntakeSummary {
  guid: string;
  name: string;
  sourceType: BuySourceType;
  status: IntakeLotStatus;
  createdAt: string;
  acceptedAt: string | null;
}

export interface CardPricing {
  scanId: string;
  intake: CardIntakeSummary | null;
  acquiredAt: string | null;
  currency: string;
  marketPrice: number | null;
  sellPrice: number | null;
  sellRule: CardSellRule;
  defaultMarkupPercent: number;
  pricingRuleId: string | null;
  pricingRuleName: string | null;
  rulePricedAt: string | null;
  isInOpenIntake: boolean;
  openBuyUsesOffers: boolean;
  intakeOffer: number | null;
  cost: number | null;
}

export interface CardPricesUpdateResult {
  updated: number;
}

export interface CardSellPrices {
  sellPrices: Record<string, number | null>;
}

export interface BuyPerformance {
  currency: string;
  paidTotal: number | null;
  cardCount: number;
  soldCount: number;
  revenue: number;
  costOfSold: number;
  profit: number;
  returnPercent: number | null;
  remainingCount: number;
  remainingCost: number;
  remainingSellValue: number;
}

export interface UnmovedBuy {
  guid: string;
  customerName: string;
  collectionGuid: string;
  collectionName: string;
  gameGuid: string | null;
  cardCount: number;
}

export type SaleChannel = (typeof SALE_CHANNELS)[number];

export interface SaleRow {
  guid: string;
  soldAt: string;
  cardId: string;
  gameKey: string | null;
  lang: string | null;
  imageUrl: string | null;
  cardName: string;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  condition: string;
  language?: string | null;
  salePrice: number | null;
  cost: number | null;
  profit: number | null;
  currency: string;
  collectionName: string | null;
  channel: SaleChannel;
  orderGuid?: string | null;
  buyGuid: string | null;
  buyName: string | null;
}

export interface SalesReportTotals {
  saleCount: number;
  revenue: number;
  cost: number | null;
  profit: number | null;
  marginPercent: number | null;
  costedCount: number;
}

export interface SalesReportDay {
  day: string;
  cardCount: number;
  revenue: number;
}

export interface SalesReport {
  currency: string;
  items: SaleRow[];
  total: number;
  page: number;
  pageSize: number;
  totals: SalesReportTotals;
  salesByDay?: SalesReportDay[];
}

export interface InventoryMargin {
  currency: string;
  cardCount: number;
  costedCount: number;
  costBasis: number;
  sellValue: number;
  sellValueOfCosted: number;
  unrealizedProfit: number;
  marginPercent: number | null;
}
