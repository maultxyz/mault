import { Platform } from "react-native";
import type {
  CardReviewWidgetProps,
  CollectionValueWidgetProps,
  ScannerActivityWidgetProps,
  ScanTotalWidgetProps,
  ShopWidgetProps,
  TasksWidgetProps,
  WidgetCardListProps,
  WidgetChange,
  WidgetLogo,
  WidgetTaskIcon,
} from "@/lib/interfaces/widgets";
import type { BusinessOverviewTaskKey } from "@magic-vault/shared";

export const HOME_WIDGETS_SUPPORTED = Platform.OS === "ios";

export const COLLECTION_VALUE_WIDGET_NAME = "CollectionValue";

export const PRICE_MOVERS_WIDGET_NAME = "TopCards";

export const SHOWCASE_WIDGET_NAME = "CardOfTheDay";

export const CARD_REVIEW_WIDGET_NAME = "CardReview";

export const WIDGET_COLLECTION_PARAMETER = "collection";

export const WIDGET_ALL_COLLECTIONS_SCOPE = "all";
export const WIDGET_TOP_COLLECTION_SCOPE = "top";
export const WIDGET_CHART_BASELINE = 0.25;

export const WIDGET_CARD_IMAGES_DIRECTORY = "card-images";
export const WIDGET_LOGO_DIRECTORY = "brand";
export const EMPTY_WIDGET_LOGO: WidgetLogo = { light: "", dark: "" };

export const WIDGET_PRICE_MOVERS_LIMIT = 5;
export const WIDGET_VALUE_CARDS_LIMIT = 3;
export const WIDGET_RECENT_CARDS_LIMIT = 3;
export const WIDGET_SALES_BAR_DAYS = 14;
export const WIDGET_SCAN_BAR_DAYS = 7;

export const WIDGET_ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const WIDGET_SUMMARY_QUERY_KEY = "widget-summary";

export const WIDGET_SUMMARY_REFRESH_MS = 60_000;

export const WIDGET_SUMMARY_IDLE_STALE_MS = 5 * 60_000;

export const BACKGROUND_WIDGET_REFRESH_TASK_NAME = "home-widget-refresh";

export const BACKGROUND_WIDGET_REFRESH_MINIMUM_INTERVAL_MINUTES = 15;

export const TASKS_WIDGET_NAME = "Notifications";

export const SHOP_WIDGET_NAME = "PriceUpdates";

export const SHOP_WIDGET_URL = "mault:///buy-and-sell";

export const PICKS_WIDGET_URL = "mault:///buy-and-sell?view=picks";

export const RESERVATIONS_WIDGET_URL = "mault:///buy-and-sell?view=reservations";

export const SALES_WIDGET_URL = "mault:///buy-and-sell?view=sales";

export const WIDGET_BUSINESS_TASK_URLS: Record<BusinessOverviewTaskKey, string> = {
  readyForPickup: RESERVATIONS_WIDGET_URL,
  toPull: RESERVATIONS_WIDGET_URL,
  readyToComplete: PICKS_WIDGET_URL,
  takeDown: "mault:///settings/marketplaces",
  heldPrices: "mault:///business/pricing",
  noPrice: "mault:///business/pricing",
  priceWarnings: "mault:///business/price-review?view=review",
  priceUpdates: "mault:///business/price-review?view=updates",
  readyToList: "mault:///buy-and-sell?view=listings",
};

export const WIDGET_BUSINESS_TASK_ICONS: Record<BusinessOverviewTaskKey, WidgetTaskIcon> = {
  readyForPickup: "bag.fill",
  toPull: "tray.and.arrow.down.fill",
  readyToComplete: "shippingbox.fill",
  takeDown: "minus.circle.fill",
  heldPrices: "tag.fill",
  noPrice: "questionmark.circle.fill",
  priceWarnings: "chart.line.uptrend.xyaxis",
  priceUpdates: "paperplane.fill",
  readyToList: "square.and.arrow.up.fill",
};

export const WIDGET_BACKLOG_TASK_KEYS: BusinessOverviewTaskKey[] = ["priceUpdates", "readyToList", "noPrice"];

export const SCAN_TOTAL_WIDGET_NAME = "ScanTotal";

export const SCANNER_ACTIVITY_WIDGET_NAME = "ScannerActivity";

export const SCANNER_ACTIVITY_WIDGET_URL = "mault:///";

export const SCANNER_ACTIVITY_WIDGET_REFRESH_MS = 60_000;

export const OPEN_NOTIFICATIONS_LINK_PARAM = "openNotifications";

export const HOME_WIDGET_URL = "mault:///";

export const MACHINES_WIDGET_URL = "mault:///machines";

export const TRADE_OFFERS_WIDGET_URL = "mault:///collections?view=trades";

export const NOTIFICATIONS_WIDGET_URL = `mault:///?${OPEN_NOTIFICATIONS_LINK_PARAM}=1`;

export const EMPTY_WIDGET_CHANGE: WidgetChange = { direction: "none", percent: "", amount: "", label: "" };

const EMPTY_WIDGET_BASE_PROPS = {
  status: "empty",
  logo: EMPTY_WIDGET_LOGO,
  url: HOME_WIDGET_URL,
  title: "Mault",
  message: "",
} as const;

export const EMPTY_COLLECTION_VALUE_WIDGET_PROPS: CollectionValueWidgetProps = {
  ...EMPTY_WIDGET_BASE_PROPS,
  kind: "collectionValue",
  scopes: {},
};

export const EMPTY_PRICE_MOVERS_WIDGET_PROPS: WidgetCardListProps = {
  ...EMPTY_WIDGET_BASE_PROPS,
  kind: "priceMovers",
  emptyMessage: "",
  scopes: {},
};

export const EMPTY_SHOWCASE_WIDGET_PROPS: WidgetCardListProps = {
  ...EMPTY_PRICE_MOVERS_WIDGET_PROPS,
  kind: "showcase",
};

export const EMPTY_CARD_REVIEW_WIDGET_PROPS: CardReviewWidgetProps = {
  ...EMPTY_WIDGET_BASE_PROPS,
  kind: "review",
  needsReviewCount: 0,
  cards: [],
  queue: [],
  acceptedScanIds: [],
  countCaption: "",
  acceptLabel: "",
  laterLabel: "",
  doneTitle: "",
  doneMessage: "",
  moreInAppMessage: "",
};

export const EMPTY_TASKS_WIDGET_PROPS: TasksWidgetProps = {
  ...EMPTY_WIDGET_BASE_PROPS,
  kind: "tasks",
  url: NOTIFICATIONS_WIDGET_URL,
  tasks: [],
  countLabel: "",
  doneTitle: "",
  doneMessage: "",
};

export const EMPTY_SHOP_WIDGET_PROPS: ShopWidgetProps = {
  ...EMPTY_WIDGET_BASE_PROPS,
  kind: "shop",
  url: SHOP_WIDGET_URL,
  figure: "",
  caption: "",
  change: EMPTY_WIDGET_CHANGE,
  bars: [],
  figures: [],
  cardsToPick: 0,
  cardsToPickLabel: "",
  accessibilityText: "",
};

export const EMPTY_SCAN_TOTAL_WIDGET_PROPS: ScanTotalWidgetProps = {
  ...EMPTY_WIDGET_BASE_PROPS,
  kind: "scanTotal",
  figure: "",
  caption: "",
  inlineText: "",
  accessibilityText: "",
};

export const EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS: ScannerActivityWidgetProps = {
  ...EMPTY_WIDGET_BASE_PROPS,
  kind: "scanning",
  url: SCANNER_ACTIVITY_WIDGET_URL,
  activityState: "idle",
  figure: "",
  figureCaption: "",
  headline: "",
  detail: "",
  weekLabel: "",
  bars: [],
  alert: "",
  recentCardsLabel: "",
  recentCards: [],
};
