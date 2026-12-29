import type { QueryClient } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import type {
  BusinessOverview,
  OrgOverview,
  OrgOverviewCard,
  TradeOffer,
  WidgetScanActivity,
  WidgetSummary,
} from "@magic-vault/shared";
import type { AppAlert, ScanLockInfo } from "@/lib/interfaces/stream";

export type HomeWidgetStatus = "empty" | "signed-out" | "ready";

export interface WidgetLogo {
  light: string;
  dark: string;
}

export interface CollectionWidgetConfiguration {
  collection?: string | null;
}

export type WidgetChangeDirection = "up" | "down" | "flat" | "none";

export interface WidgetChange {
  direction: WidgetChangeDirection;
  percent: string;
  amount: string;
  label: string;
}

export interface WidgetBar {
  value: number;
  isLatest: boolean;
}

export interface HomeWidgetBaseProps {
  status: HomeWidgetStatus;
  logo: WidgetLogo;
  url: string;
  title: string;
  message: string;
}

export interface WidgetCard {
  scanId: string;
  collectionGuid: string;
  name: string;
  detail: string;
  price: string;
  change: string;
  changeDirection: "up" | "down" | "";
  changeSinceScan: string;
  imageUri: string;
  largeImageUri: string;
  url: string;
  accessibilityText: string;
}

export interface CollectionValueWidgetScope {
  title: string;
  badge: string;
  url: string;
  totalValue: string;
  cardCount: string;
  chartValues: number[];
  change: WidgetChange;
  periodChange: WidgetChange;
  cardsLabel: string;
  cards: WidgetCard[];
  accessibilityText: string;
}

export interface CollectionValueWidgetProps extends HomeWidgetBaseProps {
  kind: "collectionValue";
  scopes: Record<string, CollectionValueWidgetScope>;
}

export interface WidgetCardListScope {
  title: string;
  url: string;
  cards: WidgetCard[];
}

export interface WidgetCardListProps extends HomeWidgetBaseProps {
  kind: "priceMovers" | "showcase";
  emptyMessage: string;
  scopes: Record<string, WidgetCardListScope>;
}

export interface CardReviewWidgetProps extends HomeWidgetBaseProps {
  kind: "review";
  needsReviewCount: number;
  cards: WidgetCard[];
  queue: string[];
  acceptedScanIds: string[];
  countCaption: string;
  acceptLabel: string;
  laterLabel: string;
  doneTitle: string;
  doneMessage: string;
  moreInAppMessage: string;
}

export interface WidgetTask {
  key: string;
  icon: WidgetTaskIcon;
  label: string;
  count: string;
  url: string;
  isUrgent: boolean;
}

export type WidgetTaskIcon =
  | "exclamationmark.triangle.fill"
  | "bell.fill"
  | "bag.fill"
  | "shippingbox.fill"
  | "checkmark.seal.fill"
  | "tray.and.arrow.down.fill"
  | "arrow.left.arrow.right"
  | "minus.circle.fill"
  | "tag.fill"
  | "chart.line.uptrend.xyaxis"
  | "paperplane.fill"
  | "square.and.arrow.up.fill"
  | "questionmark.circle.fill"
  | "dollarsign.circle.fill";

export interface TasksWidgetProps extends HomeWidgetBaseProps {
  kind: "tasks";
  tasks: WidgetTask[];
  countLabel: string;
  doneTitle: string;
  doneMessage: string;
}

export interface ShopWidgetProps extends HomeWidgetBaseProps {
  kind: "shop";
  figure: string;
  caption: string;
  change: WidgetChange;
  bars: WidgetBar[];
  figures: WidgetTask[];
  cardsToPick: number;
  cardsToPickLabel: string;
  accessibilityText: string;
}

export type ScannerActivityState = "scanning" | "idle" | "unknown";

export interface ScannerActivityWidgetProps extends HomeWidgetBaseProps {
  kind: "scanning";
  activityState: ScannerActivityState;
  figure: string;
  figureCaption: string;
  headline: string;
  detail: string;
  weekLabel: string;
  bars: WidgetBar[];
  alert: string;
  recentCardsLabel: string;
  recentCards: WidgetCard[];
}

export interface ScanTotalWidgetProps extends HomeWidgetBaseProps {
  kind: "scanTotal";
  figure: string;
  caption: string;
  inlineText: string;
  accessibilityText: string;
}

export type HomeWidgetProps =
  | CollectionValueWidgetProps
  | WidgetCardListProps
  | CardReviewWidgetProps
  | TasksWidgetProps
  | ShopWidgetProps
  | ScannerActivityWidgetProps
  | ScanTotalWidgetProps;

export interface ScannerActivityTimelineEntry {
  date: Date;
  props: ScannerActivityWidgetProps;
}

export interface ScannerActivityTimelineOptions {
  t: TFunction;
  locale: string;
  logo: WidgetLogo;
  locks: Record<string, ScanLockInfo>;
  collectionNames: Map<string, string>;
  overview: OrgOverview;
  scanActivity: WidgetScanActivity[];
  latestDeviceAlert: WidgetSummary["latestDeviceAlert"];
  recentCards: WidgetCard[];
  now: number;
}

export interface WidgetCollectionOption {
  name: string;
  value: string;
}

export interface WidgetCollectionOptions {
  collectionValue: WidgetCollectionOption[];
  other: WidgetCollectionOption[];
}

export interface HomeWidgetSnapshots {
  collectionValue?: CollectionValueWidgetProps;
  priceMovers?: WidgetCardListProps;
  showcase?: WidgetCardListProps;
  tasks?: TasksWidgetProps;
  shop?: ShopWidgetProps;
  scanTotal?: ScanTotalWidgetProps;
  scannerActivity?: ScannerActivityTimelineEntry[];
  collectionOptions: WidgetCollectionOptions;
}

export interface SignedOutHomeWidgetSnapshotsOptions {
  t: TFunction;
  logo: WidgetLogo;
}

export interface HomeWidgetLiveScanners {
  locks: Record<string, ScanLockInfo>;
  collectionNames: Map<string, string>;
}

export interface HomeWidgetShopData {
  businessOverview: BusinessOverview | null | undefined;
  priceUpdateCardCount: number;
  priceWarningCardCount: number;
}

export interface HomeWidgetSnapshotsOptions extends HomeWidgetShopData {
  t: TFunction;
  locale: string;
  formatPrice: (value: number) => string;
  formatCompactPrice: (value: number) => string;
  overview: OrgOverview;
  tradeOffers: TradeOffer[];
  alerts: Pick<AppAlert, "message">[];
  liveScanners: HomeWidgetLiveScanners | null;
  widgetSummary: WidgetSummary | undefined;
  cardImageUris: Map<string, string>;
  logo: WidgetLogo;
  now: number;
}

export interface WidgetSummaryPropsOptions {
  t: TFunction;
  locale: string;
  formatPrice: (value: number) => string;
  formatCompactPrice: (value: number) => string;
  summary: WidgetSummary;
  cardImageUris: Map<string, string>;
  logo: WidgetLogo;
  pendingAcceptedScanIds: ReadonlySet<string>;
  now: number;
}

export interface WidgetCardOptions {
  detail?: string;
  opensReview?: boolean;
  includesLargeImage?: boolean;
}

export type WidgetCardFormatOptions = Pick<WidgetSummaryPropsOptions, "t" | "locale" | "formatPrice" | "cardImageUris">;

export interface WidgetImageUrlsOptions {
  summary: WidgetSummary;
  recentCards: OrgOverviewCard[];
  now: number;
}

export interface WidgetTasksOptions {
  t: TFunction;
  locale: string;
  tradeOffers: TradeOffer[];
  alertCount: number;
  businessOverview: BusinessOverview | null;
  priceUpdateCardCount: number;
  priceWarningCardCount: number;
  widgetSummary: WidgetSummary | undefined;
}

export interface ShopWidgetOptions {
  t: TFunction;
  locale: string;
  logo: WidgetLogo;
  formatPrice: (value: number) => string;
  formatCompactPrice: (value: number) => string;
  businessOverview: BusinessOverview;
}

export interface PendingReviewAccept {
  collectionGuid: string;
  sentAt: number | null;
}

export interface CardReviewWidgetSyncOptions {
  queryClient: QueryClient;
  summaryUpdatedAt: number;
  buildProps: (pendingAcceptedScanIds: ReadonlySet<string>) => CardReviewWidgetProps;
}
