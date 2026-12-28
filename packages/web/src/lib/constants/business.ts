import type {
  ValueChange,
} from "@magic-vault/shared";
import type { PageRequest } from "@/lib/interfaces/pagination";
import type {
  SettingsSectionSkeletonProps,
  TableSkeletonColumn,
} from "@/lib/interfaces/skeletons";
import type {
  BusinessBadgeVariant,
  BusinessStatus,
  PricingReviewView,
  PricingWorkspaceView,
} from "@/lib/interfaces/business";
import {
  type Icon,
  IconAlertTriangle,
  IconBookmark,
  IconBuildingStore,
  IconCash,
  IconChecks,
  IconCircleCheck,
  IconCircleX,
  IconClock,
  IconCoins,
  IconCurrencyOff,
  IconPackageExport,
  IconPencil,
  IconReportMoney,
  IconSend,
  IconShieldCheck,
  IconSparkles,
  IconTrendingDown,
  IconTag,
  IconTagOff,
  IconTags,
  IconTruckDelivery,
} from "@tabler/icons-react";
import { CARD_RESERVATION_REQUEST_PARAM } from "@/lib/constants/card-reservations";
import {
  BUSINESS_LIST_SEARCH_PARAM,
  CARD_RESERVATIONS_WEB_PATH,
  ORDER_BATCH_PICK_PATH,
  ORDER_PICK_SEARCH_PARAM,
  ORDER_PICKS_PATH,
  SALES_REPORT_BUY_PARAM,
  type BusinessOverviewTaskKey,
  type BusinessStage,
  type BuySourceType,
  type BuyStartFormValues,
  type IntakeLotStatus,
  type SetPricesTab,
  type PricingRuleTemplateKey,
  type RepriceScope,
} from "@magic-vault/shared";

export const ORDERS_PATH = "/app/orders";
export const INTAKE_PATH = `${ORDERS_PATH}/intake`;
export const PICKS_PATH = ORDER_PICKS_PATH;
export const PICK_IMPORT_PATH = `${PICKS_PATH}/new`;
export const PICK_IMPORT_CHANNEL_PARAM = "channel";
export const MANAPOOL_PICK_IMPORT_PATH = `${PICK_IMPORT_PATH}?${PICK_IMPORT_CHANNEL_PARAM}=manapool`;
export const LISTINGS_PATH = `${ORDERS_PATH}/listings`;
export const LISTED_CARDS_PATH = `${LISTINGS_PATH}/cards`;
export const PRICE_LABELS_PATH = `${ORDERS_PATH}/labels`;
export const SALES_PATH = `${ORDERS_PATH}/sales`;
export const BUSINESS_PRICING_PATH = `${ORDERS_PATH}/pricing`;
export const BUSINESS_PRICING_TAB_PARAM = "tab";
export const BUSINESS_PRICING_CHANGES_TAB = "changes";
export const BUSINESS_PRICING_UPDATES_TAB = "updates";
export const PRICE_WARNINGS_PARAM = "attention";
export const PRICE_WARNINGS_PARAM_VALUE = "1";
export const PRICING_UPDATES_PATH = `${BUSINESS_PRICING_PATH}?${BUSINESS_PRICING_TAB_PARAM}=${BUSINESS_PRICING_UPDATES_TAB}`;
export const SHOP_CATALOGS_PATH = `${ORDERS_PATH}/catalogs`;
export const SHOP_CATALOG_NEW_PATH = `${SHOP_CATALOGS_PATH}/new`;
export const SHOP_CATALOG_GUID_PARAM = "catalogGuid";
export const SHOP_CATALOG_EDIT_ROUTE_PATH = `${SHOP_CATALOGS_PATH}/:${SHOP_CATALOG_GUID_PARAM}/edit`;
export const shopCatalogEditPath = (catalogGuid: string) => `${SHOP_CATALOGS_PATH}/${catalogGuid}/edit`;
export const SHOP_CATALOG_LINK_PARAM = "link";
export const shopCatalogLinkPath = (catalogGuid: string) =>
  `${SHOP_CATALOGS_PATH}?${SHOP_CATALOG_LINK_PARAM}=${catalogGuid}`;
export const RESERVATIONS_PATH = CARD_RESERVATIONS_WEB_PATH;
export const reservationRequestsPath = (requestGuids: readonly string[]) =>
  requestGuids.length === 1
    ? `${RESERVATIONS_PATH}?${CARD_RESERVATION_REQUEST_PARAM}=${requestGuids[0]}`
    : RESERVATIONS_PATH;
export const PICK_BATCH_PATH = ORDER_BATCH_PICK_PATH;
export const PACKING_SLIPS_PATH = `${PICKS_PATH}/packing-slips`;
export const LEGACY_INTAKE_PATH = "/app/intake";
export const LEGACY_PICKS_VIEW_PARAM = "view";
export const LEGACY_PICKS_VIEW = "picks";
export const LEGACY_REPORTS_PATH = "/app/reports";

export const intakeReceiptPath = (guid: string, autoPrint = false) =>
  `${INTAKE_PATH}/${guid}/receipt${autoPrint ? `?${RECEIPT_PRINT_PARAM}=1` : ""}`;

export const BUSINESS_INTAKE_VIEW = "intake";
export const BUSINESS_PICKS_VIEW = "picks";
export const BUSINESS_RESERVATIONS_VIEW = "reservations";
export const BUSINESS_LABELS_VIEW = "labels";
export const BUSINESS_SALES_VIEW = "sales";
export const BUSINESS_PRICING_VIEW = "pricing";
export const BUSINESS_CATALOGS_VIEW = "catalogs";
export const BUSINESS_LISTINGS_VIEW = "listings";
const ordersQuery = (orderGuids: string[]) =>
  new URLSearchParams(orderGuids.map((orderGuid) => [ORDER_PARAM, orderGuid])).toString();
export const pickBatchPath = (orderGuids: string[]) =>
  `${PICK_BATCH_PATH}?${ordersQuery(orderGuids)}`;
export const packingSlipsPath = (orderGuids: string[]) =>
  `${PACKING_SLIPS_PATH}?${ordersQuery(orderGuids)}`;
export const picksPath = (orderGuid?: string | null) =>
  `${PICKS_PATH}${orderGuid ? `?${ORDER_PARAM}=${orderGuid}` : ""}`;

export const INTAKE_LOT_PARAM = "lot";
export const BUSINESS_STATUS_FILTER_ALL = "all";
export const PICK_ASSIGNEE_UNASSIGNED_VALUE = "unassigned";
export const BUSINESS_OVERVIEW_VIEW_PARAM = "view";
export const BUSINESS_OVERVIEW_RANGE_PARAM = "range";
export const BUSINESS_OVERVIEW_COLLECTION_PARAM = "collection";
export const BUSINESS_OVERVIEW_CHECK_PARAM = "check";
export const BUSINESS_OVERVIEW_MAIN_VIEW = "overview";
export const BUSINESS_ACCURACY_VIEW = "accuracy";
export const BUSINESS_STAFF_VIEW = "staff";
export const BUSINESS_ACCURACY_PATH = `${ORDERS_PATH}/accuracy`;
export const BUSINESS_STAFF_PATH = `${ORDERS_PATH}/staff`;
export const BUSINESS_SALES_METRICS = ["count", "revenue"] as const;
export const BUSINESS_OVERVIEW_TASK_ICONS = {
  readyForPickup: IconBookmark,
  readyToComplete: IconPackageExport,
  toPull: IconTruckDelivery,
  takeDown: IconTagOff,
  heldPrices: IconChecks,
  priceWarnings: IconAlertTriangle,
  noPrice: IconCurrencyOff,
  priceUpdates: IconSend,
  readyToList: IconTags,
} as const satisfies Record<BusinessOverviewTaskKey, Icon>;
export const NEXT_OPEN_PICK_PAGE: PageRequest = { page: 1, selected: null, status: "open" };
export const REPRICE_UNDO_TOAST_DURATION_MS = 15_000;
export const PICK_ALL_RESERVATIONS_BUSY_KEY = "pick-all-reservations";
export const READY_PICKS_PATH = `${PICKS_PATH}?status=ready`;

export const intakeLotPath = (lotGuid: string) => `${INTAKE_PATH}?${INTAKE_LOT_PARAM}=${lotGuid}`;
export const BUSINESS_OVERVIEW_SECTION_HEADING_CLASS =
  "font-heading text-base font-semibold text-foreground md:text-sm";
export const BUSINESS_OVERVIEW_ROW_CLASS =
  "flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-foreground/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring md:gap-2 md:px-2.5 md:py-1.5";
export const BUSINESS_OVERVIEW_PANEL_LINK_CLASS =
  "rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
export const BUSINESS_OVERVIEW_LIST_CLASS =
  "flex flex-col divide-y overflow-hidden rounded-card border bg-card";
export const BUSINESS_OVERVIEW_STAT_GRID_CLASS: Readonly<Record<number, string>> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-2 max-md:[&>*:last-child]:col-span-2 md:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
  5: "grid-cols-2 max-lg:[&>*:last-child]:col-span-2 lg:grid-cols-5",
  6: "grid-cols-2 md:grid-cols-3 xl:grid-cols-6",
};
export const BUSINESS_OVERVIEW_PANEL_GRID_CLASS: Readonly<Record<number, string>> = {
  1: "grid-cols-1",
  2: "grid-cols-1 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]",
  3: "grid-cols-1 md:grid-cols-2 max-xl:[&>*:first-child]:md:col-span-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]",
};
export const BUSINESS_OVERVIEW_FLOW_CLASS =
  "grid rounded-card border bg-card max-md:divide-y md:divide-x";
export const BUSINESS_OVERVIEW_FLOW_STAGE_CLASS =
  "grid h-full grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-3 gap-y-0.5 px-3 py-3 transition-colors group-first/stage:rounded-t-card group-last/stage:rounded-b-card hover:bg-foreground/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring md:grid-cols-1 md:gap-y-1 md:px-4 md:py-2.5 md:group-first/stage:rounded-l-card md:group-first/stage:rounded-tr-none md:group-last/stage:rounded-r-card md:group-last/stage:rounded-bl-none";
export const BUSINESS_OVERVIEW_FLOW_GRID_CLASS: Readonly<Record<number, string>> = {
  3: "md:grid-cols-3",
  4: "md:grid-cols-4",
  5: "md:grid-cols-5",
};
export const BUSINESS_STAGE_VIEWS = {
  intake: [BUSINESS_INTAKE_VIEW],
  pricing: [BUSINESS_PRICING_VIEW],
  listings: [BUSINESS_LISTINGS_VIEW, BUSINESS_CATALOGS_VIEW, BUSINESS_LABELS_VIEW],
  orders: [BUSINESS_PICKS_VIEW, BUSINESS_RESERVATIONS_VIEW],
  reports: [BUSINESS_SALES_VIEW, BUSINESS_STAFF_VIEW, BUSINESS_ACCURACY_VIEW],
} as const satisfies Record<BusinessStage, readonly string[]>;
export const BUSINESS_PAGE_VIEW_PATHS = {
  [BUSINESS_OVERVIEW_MAIN_VIEW]: ORDERS_PATH,
  [BUSINESS_INTAKE_VIEW]: INTAKE_PATH,
  [BUSINESS_PRICING_VIEW]: BUSINESS_PRICING_PATH,
  [BUSINESS_LISTINGS_VIEW]: LISTINGS_PATH,
  [BUSINESS_CATALOGS_VIEW]: SHOP_CATALOGS_PATH,
  [BUSINESS_LABELS_VIEW]: PRICE_LABELS_PATH,
  [BUSINESS_PICKS_VIEW]: PICKS_PATH,
  [BUSINESS_RESERVATIONS_VIEW]: RESERVATIONS_PATH,
  [BUSINESS_SALES_VIEW]: SALES_PATH,
  [BUSINESS_STAFF_VIEW]: BUSINESS_STAFF_PATH,
  [BUSINESS_ACCURACY_VIEW]: BUSINESS_ACCURACY_PATH,
} as const;
export const BUSINESS_STAGE_ICONS = {
  intake: IconCash,
  pricing: IconTag,
  listings: IconBuildingStore,
  orders: IconPackageExport,
  reports: IconReportMoney,
} as const satisfies Record<BusinessStage, Icon>;
export const ORDER_PARAM = ORDER_PICK_SEARCH_PARAM;

export const INTAKE_LOT_CARDS_PAGE_SIZE = 50;
export const SCANNER_BUY_RECENT_CARDS_COUNT = 10;
export const SCANNER_BUY_RECENT_CARDS_PAGE = 1;
export const FLEET_REFETCH_MS = 15_000;
export const BUSINESS_LIST_SKELETON_COUNT = 5;
export const ACTIVITY_ALL_FILTER = "all";

export const SERVICE_INTERVAL_PRESETS = [2000, 5000, 10000] as const;
export const COST_MODES = ["spread", "each"] as const;

export const STATUS_BADGE_VARIANTS: Record<
  BusinessStatus,
  BusinessBadgeVariant
> = {
  open: "info",
  accepted: "success",
  fulfilled: "success",
  completed: "success",
  cancelled: "secondary",
};
export const INTAKE_STATUS_ICONS: Record<IntakeLotStatus, Icon> = {
  open: IconClock,
  accepted: IconCircleCheck,
  cancelled: IconCircleX,
};
export const INTAKE_OFFER_FIGURES_GRID_CLASS: Record<BuySourceType, string> = {
  customer: "grid-cols-2 sm:grid-cols-4",
  vendor: "grid-cols-2 md:grid-cols-3",
  opened: "grid-cols-2",
};
export const INTAKE_PERFORMANCE_GRID_CLASS = "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6";
export const INTAKE_CARD_PARAM = "card";
export const INTAKE_REVIEW_PARAM = "review";
export const RECEIPT_PRINT_PARAM = "print";

export const SELL_PRICE_ONLY_TABS: readonly SetPricesTab[] = ["sell"];

export const salesPath = (buyGuid?: string | null) =>
  `${SALES_PATH}${buyGuid ? `?${SALES_REPORT_BUY_PARAM}=${buyGuid}` : ""}`;
export const salesSearchPath = (cardName: string) =>
  `${SALES_PATH}?${new URLSearchParams({ [BUSINESS_LIST_SEARCH_PARAM]: cardName })}`;
export const SALES_DEFAULT_RANGE_DAYS = 30;
export const SALES_PRESET_RANGE_DAYS = { "7d": 7, "30d": 30, "90d": 90 } as const;
export const SALES_ALL_RANGE = "all";
export const SALES_CUSTOM_RANGE = "custom";
export const SALES_RANGES = ["7d", "30d", "90d", SALES_ALL_RANGE, SALES_CUSTOM_RANGE] as const;
export const SALES_DEFAULT_RANGE = "30d";
export const SALES_CHART_MIN_DAYS = 2;
export const SALES_CHART_MAX_DAYS = 366;
export const REPORT_PAGE_STACK_CLASS = "flex flex-col gap-4 md:gap-3";
export const REPORT_FIGURES_GRID_CLASS = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-2 md:grid-cols-4",
  5: "grid-cols-2 md:grid-cols-5",
  6: "grid-cols-2 md:grid-cols-3 lg:grid-cols-6",
} as const;
export const REPORT_FIGURES_UNCOMPACTED_TILE_COUNT = 4;
export const SALES_TABLE_SKELETON_ROWS = 8;
export const BUY_START_MEMORY_STORAGE_KEY = "mault:buy-start";
export const PACKING_SLIP_PRINT_OPTIONS_KEY = "packing-slips:print";
export const BUY_NO_STORAGE_LOCATION_OPTION = "none";
export const BUY_START_DEFAULT_VALUES: BuyStartFormValues = {
  sourceType: "customer",
  name: "",
  contact: "",
  notes: "",
  collectionGuid: "",
  storageLocationGuid: "",
};

export const ACCURACY_CHECKS_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-24" },
  { barClassName: "w-20" },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-20" },
  { barClassName: "w-14" },
];

export const STAFF_THROUGHPUT_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-24" },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-24" },
];

export const STAFF_ACTIVITY_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-24" },
  { barClassName: "w-20" },
  { barClassName: "w-3/4", className: "flex-[3]" },
];

export const SALES_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-20" },
  { barClassName: "w-32", className: "flex-[2]" },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-16" },
  { barClassName: "w-20" },
];

export const INTAKE_CARDS_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-32", className: "flex-[2]" },
  { barClassName: "w-24" },
  { barClassName: "w-10" },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-12", alignsEnd: true },
];

export const BUSINESS_TABLE_SKELETON_ROWS = 6;
export const BUSINESS_DETAIL_SKELETON_ROWS = 8;
export const PICK_SKELETON_ROWS = 4;
export const FLEET_DEVICE_SKELETON_COUNT = 3;
export const FLEET_ALERT_SKELETON_ROWS = 3;
export const BUSINESS_OVERVIEW_SKELETON_TILES = 4;
export const BUSINESS_OVERVIEW_TODO_SKELETON_ROWS = 4;
export const SCANNER_BUY_RECENT_CARDS_SKELETON_ROWS = 3;
export const SHOP_CATALOG_SKELETON_ROWS = 2;
export const SHOP_CATALOG_EDITOR_SKELETON_SECTIONS: readonly SettingsSectionSkeletonProps[] = [
  { fields: 1 },
  { fields: 2 },
  { fields: 1 },
  { fields: 2 },
];

export const PRICING_RULE_NONE_OPTION = "none";
export const PRICING_RULE_ANY_GAME_OPTION = "any";
export const REPRICE_ALL_COLLECTIONS_OPTION = "all";
export const NO_PRICED_COLLECTIONS: readonly string[] = [];
export const PRICING_RULE_NEW_ID = "new";
export const BUSINESS_PRICING_TABS = [
  "selling",
  "buying",
  "market",
  BUSINESS_PRICING_UPDATES_TAB,
  BUSINESS_PRICING_CHANGES_TAB,
] as const;
export const BUSINESS_PRICING_DEFAULT_TAB = "selling";
export const PRICING_WORKSPACE_VIEW_PARAM = "view";
export const PRICING_WORKSPACE_RULE_PARAM = "rule";
export const PRICING_WORKSPACE_REVIEW_VIEWS = ["review", "held", "noPrice", "atLimit", "updates"] as const;
export const PRICING_WORKSPACE_DECISION_VIEWS = ["review", "held", "noPrice"] as const;
export const PRICING_WORKSPACE_RULE_VIEWS = ["base", "rule", "newRule"] as const;
export const PRICING_WORKSPACE_SETUP_VIEWS = ["buy", "marketplaces", "schedule", "history"] as const;
export const PRICING_WORKSPACE_VIEWS = [
  ...PRICING_WORKSPACE_REVIEW_VIEWS,
  ...PRICING_WORKSPACE_RULE_VIEWS,
  ...PRICING_WORKSPACE_SETUP_VIEWS,
] as const;
export const PRICING_WORKSPACE_SKELETON_ROWS = 10;
export const PRICING_WORKSPACE_TESTER_VIEWS: readonly PricingWorkspaceView[] = [
  "base",
  "rule",
  "buy",
  "marketplaces",
];
export const PRICING_WORKSPACE_VIEW_BY_TAB: Readonly<Record<string, PricingWorkspaceView>> = {
  market: "base",
  selling: "rule",
  buying: "buy",
  [BUSINESS_PRICING_UPDATES_TAB]: "updates",
  [BUSINESS_PRICING_CHANGES_TAB]: "history",
};
export const PRICING_EXAMPLE_DEBOUNCE_MS = 250;
export const PRICING_INVENTORY_DEBOUNCE_MS = 900;
export const PRICING_REVIEW_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-32", className: "flex-[2]" },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-16", alignsEnd: true },
  { barClassName: "w-24" },
];
export const PRICING_RULES_HOW_IT_WORKS_STEPS = ["first", "second", "third"] as const;
export const PRICING_RULE_EXTRA_OPTION = "extra";
export const PRICING_SELLING_PATH = `${BUSINESS_PRICING_PATH}?${BUSINESS_PRICING_TAB_PARAM}=selling`;
export const PRICING_CHANGES_PATH = `${BUSINESS_PRICING_PATH}?${BUSINESS_PRICING_TAB_PARAM}=${BUSINESS_PRICING_CHANGES_TAB}`;
export const PRICE_WARNINGS_PATH = `${PRICING_CHANGES_PATH}&${PRICE_WARNINGS_PARAM}=${PRICE_WARNINGS_PARAM_VALUE}`;
export const PRICE_REVIEW_PATH = `${BUSINESS_PRICING_PATH}/review`;
export const priceReviewPath = (view: PricingReviewView) =>
  `${PRICE_REVIEW_PATH}?${PRICING_WORKSPACE_VIEW_PARAM}=${view}`;
export const PRICE_ALERTS_SHOWN_ON_PAGE_PATHS: readonly string[] = [
  ORDERS_PATH,
  BUSINESS_PRICING_PATH,
  PRICE_REVIEW_PATH,
];
export const PRICING_RULE_PATH_PATTERN = `${BUSINESS_PRICING_PATH}/rules/:ruleId`;
export const LEGACY_PRICING_RULE_PATH_PATTERN = "/app/settings/pricing/rules/:ruleId";

export function pricingRulePath(ruleId: string): string {
  return `${BUSINESS_PRICING_PATH}/rules/${ruleId}`;
}

export const PRICING_RULE_TEMPLATE_ICONS: Record<PricingRuleTemplateKey, Icon> = {
  undercut: IconTrendingDown,
  bulkMinimum: IconCoins,
  protectMargin: IconShieldCheck,
  premiumFoils: IconSparkles,
  scratch: IconPencil,
};

export const REPRICE_ALL_INVENTORY_SCOPE: RepriceScope = {};

export const INTAKE_HISTORY_PAGE: PageRequest = { page: 1, selected: null };

export const PRICE_CHANGE_TEXT_CLASS: Record<ValueChange["direction"], string> = {
  up: "text-success-foreground",
  down: "text-destructive",
  flat: "text-foreground/70",
};

export const EMPLOYEE_TITLE_FORM_ID = "employee-title-form";
