import type { ValueChange } from "@magic-vault/shared";
import type { PageRequest } from "@/lib/interfaces/pagination";
import type {
  SettingsSectionSkeletonProps,
  TableSkeletonColumn,
} from "@/lib/interfaces/skeletons";
import type {
  BusinessBadgeVariant,
  BusinessStatus,
  PricingWorkspaceView,
  PricingRuleTemplate,
  SetPricesTab,
} from "@/lib/interfaces/business";
import type { PickImportFormValues } from "@/schemas/business.schema";
import type { PricingRuleFormValues } from "@/schemas/pricing-rule-form.schema";
import {
  type Icon,
  IconBookmark,
  IconCash,
  IconCircleCheck,
  IconCircleX,
  IconClock,
  IconCoins,
  IconPackageExport,
  IconPencil,
  IconShieldCheck,
  IconSparkles,
  IconTrendingDown,
  IconTag,
  IconTruckDelivery,
} from "@tabler/icons-react";
import { CARD_RESERVATION_REQUEST_PARAM } from "@/lib/constants/card-reservations";
import {
  CARD_RESERVATIONS_WEB_PATH,
  ORDER_BATCH_PICK_PATH,
  ORDER_PICK_SEARCH_PARAM,
  ORDER_PICKS_PATH,
  SALES_REPORT_BUY_PARAM,
  type BuyStartFormValues,
  type CardCostFormValues,
  type IntakeLotStatus,
  type SellPriceFormValues,
  type CsvImportField,
  type RepriceScope,
  PRICING_ATTENTION_VIEWS,
} from "@magic-vault/shared";

export const ORDERS_PATH = "/app/orders";
export const INTAKE_PATH = `${ORDERS_PATH}/intake`;
export const PICKS_PATH = ORDER_PICKS_PATH;
export const PICK_IMPORT_PATH = `${PICKS_PATH}/new`;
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
export const BUSINESS_VIEW_PATHS = {
  [BUSINESS_INTAKE_VIEW]: INTAKE_PATH,
  [BUSINESS_PICKS_VIEW]: PICKS_PATH,
  [BUSINESS_RESERVATIONS_VIEW]: RESERVATIONS_PATH,
  [BUSINESS_SALES_VIEW]: SALES_PATH,
  [BUSINESS_PRICING_VIEW]: BUSINESS_PRICING_PATH,
  [BUSINESS_LABELS_VIEW]: PRICE_LABELS_PATH,
  [BUSINESS_CATALOGS_VIEW]: SHOP_CATALOGS_PATH,
} as const;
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
export const BUSINESS_OVERVIEW_ACCURACY_VIEW = "accuracy";
export const BUSINESS_OVERVIEW_VIEWS = [BUSINESS_OVERVIEW_MAIN_VIEW, "staff", BUSINESS_OVERVIEW_ACCURACY_VIEW] as const;
export const BUSINESS_ACCURACY_PATH = `${ORDERS_PATH}?${BUSINESS_OVERVIEW_VIEW_PARAM}=${BUSINESS_OVERVIEW_ACCURACY_VIEW}`;
export const BUSINESS_SALES_METRICS = ["count", "revenue"] as const;
export const BUSINESS_ATTENTION_ICONS = {
  readyForPickup: IconBookmark,
  readyToComplete: IconPackageExport,
  toPull: IconTruckDelivery,
  openIntake: IconCash,
  priceUpdates: IconTag,
} as const;
export const ORDER_SHORT_LINE_SUBSTITUTE_BUTTONS = 3;
export const REPRICE_UNDO_TOAST_DURATION_MS = 15_000;
export const PICK_ALL_RESERVATIONS_BUSY_KEY = "pick-all-reservations";
export const READY_PICKS_PATH = `${PICKS_PATH}?status=ready`;

export const BUSINESS_SECTION_PATHS = {
  intake: INTAKE_PATH,
  picks: PICKS_PATH,
  reservations: RESERVATIONS_PATH,
  pricing: PRICING_UPDATES_PATH,
} as const;
export const intakeLotPath = (lotGuid: string) => `${INTAKE_PATH}?${INTAKE_LOT_PARAM}=${lotGuid}`;
export const BUSINESS_SECTION_VIEWS = [
  BUSINESS_INTAKE_VIEW,
  BUSINESS_PICKS_VIEW,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_SALES_VIEW,
  BUSINESS_PRICING_VIEW,
  BUSINESS_LABELS_VIEW,
  BUSINESS_CATALOGS_VIEW,
] as const;
export const BUSINESS_OVERVIEW_SECTION_HEADING_CLASS =
  "font-heading text-base font-semibold text-foreground md:text-sm";
export const BUSINESS_OVERVIEW_ROW_CLASS =
  "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-foreground/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:gap-2";
export const BUSINESS_PAGE_VIEWS = [BUSINESS_OVERVIEW_MAIN_VIEW, ...BUSINESS_SECTION_VIEWS] as const;
export const BUSINESS_MOBILE_PAGE_VIEWS = [
  BUSINESS_OVERVIEW_MAIN_VIEW,
  BUSINESS_INTAKE_VIEW,
  BUSINESS_PICKS_VIEW,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_SALES_VIEW,
  BUSINESS_PRICING_VIEW,
  BUSINESS_LABELS_VIEW,
  BUSINESS_OVERVIEW_ACCURACY_VIEW,
  BUSINESS_CATALOGS_VIEW,
] as const;
export const BUSINESS_PAGE_VIEW_PATHS = {
  [BUSINESS_OVERVIEW_MAIN_VIEW]: ORDERS_PATH,
  [BUSINESS_OVERVIEW_ACCURACY_VIEW]: BUSINESS_ACCURACY_PATH,
  ...BUSINESS_VIEW_PATHS,
} as const;
export const ORDER_PARAM = ORDER_PICK_SEARCH_PARAM;

export const INTAKE_LOT_CARDS_PAGE_SIZE = 50;
export const SCANNER_BUY_RECENT_CARDS_COUNT = 10;
export const SCANNER_BUY_RECENT_CARDS_PAGE = 1;
export const FLEET_REFETCH_MS = 15_000;
export const BUSINESS_LIST_SKELETON_COUNT = 5;
export const ACTIVITY_ALL_FILTER = "all";

export const ORDER_PULL_SHEET_HEADERS = [
  "Location",
  "Position",
  "Collection",
  "Bin",
  "Card",
  "Set",
  "Number",
  "Condition",
  "Language",
  "Foil",
  "Order",
  "Order bin",
] as const;

export const PICK_IMPORT_STEPS = ["source", "columns", "review"] as const;
export const PICK_IMPORT_CREATE_MODES = ["together", "separate"] as const;
export const PICK_IMPORT_COMPOSITIONS = [
  "reference",
  "master-detail",
  "single",
] as const;
export const PICK_IMPORT_FIELDS = [
  "name",
  "tcgplayerId",
  "cardmarketId",
  "quantity",
  "orderRef",
  "setCode",
  "setName",
  "collectorNumber",
  "condition",
  "foil",
  "language",
  "unitPrice",
] as const satisfies readonly CsvImportField[];
export const PICK_IMPORT_NO_COLUMN = "none";
export const PICK_IMPORT_DEFAULT_VALUES: PickImportFormValues = {
  text: "",
  createMode: "together",
  salesChannel: null,
  pickName: "",
  orderNames: [],
};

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
export const INTAKE_CARD_PARAM = "card";
export const INTAKE_REVIEW_PARAM = "review";
export const RECEIPT_PRINT_PARAM = "print";

export const SET_PRICES_TABS = ["sell", "cost", "reprice"] as const;
export const SELL_PRICE_ONLY_TABS: readonly SetPricesTab[] = ["sell"];
export const SELL_PRICE_FORM_DEFAULT_VALUES: SellPriceFormValues = {
  mode: "default",
  fixedPrice: 0,
};
export const CARD_COST_FORM_DEFAULT_VALUES: CardCostFormValues = {
  mode: "each",
  amount: 0,
};

export const salesPath = (buyGuid?: string | null) =>
  `${SALES_PATH}${buyGuid ? `?${SALES_REPORT_BUY_PARAM}=${buyGuid}` : ""}`;
export const SALES_DEFAULT_RANGE_DAYS = 30;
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

export const PRICE_CHANGES_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-24" },
  { barClassName: "w-32", className: "flex-[2]" },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-16", alignsEnd: true },
  { barClassName: "w-24" },
  { barClassName: "w-16" },
];

export const PRICE_WARNINGS_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-32", className: "flex-[2]" },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-16", alignsEnd: true },
  { barClassName: "w-16", alignsEnd: true },
  { barClassName: "w-20", alignsEnd: true },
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
export const BUSINESS_OVERVIEW_SECTION_SKELETON_COUNT = 2;
export const BUSINESS_OVERVIEW_SECTION_SKELETON_TILES = 2;
export const BUSINESS_OVERVIEW_TODO_SKELETON_ROWS = 2;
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
export const PRICING_RULE_NEW_ID = "new";
export const PRICING_RULE_CARD_SCOPES = ["all", "some"] as const;
export const PRICING_RULE_ADJUST_DIRECTIONS = ["none", "lower", "raise"] as const;
export const PRICING_RULE_ADJUST_UNITS = ["percent", "amount"] as const;
export const PRICING_RULE_LOWER_PERCENT_MAX = 90;
export const PRICING_RULE_FALLBACK_SLOTS = 2;
export const PRICING_RULE_EXAMPLE_MARKET_PRICES = [0.5, 5, 25, 100] as const;
export const BUSINESS_PRICING_TABS = [
  "market",
  "selling",
  "buying",
  BUSINESS_PRICING_UPDATES_TAB,
  BUSINESS_PRICING_CHANGES_TAB,
] as const;
export const BUSINESS_PRICING_DEFAULT_TAB = "selling";
export const PRICING_WORKSPACE_VIEW_PARAM = "view";
export const PRICING_WORKSPACE_RULE_PARAM = "rule";
export const PRICING_WORKSPACE_REVIEW_VIEWS = [
  "review",
  ...PRICING_ATTENTION_VIEWS,
  "updates",
  "history",
] as const;
export const PRICING_WORKSPACE_RULE_VIEWS = ["base", "rule", "newRule"] as const;
export const PRICING_WORKSPACE_SETUP_VIEWS = ["buy", "marketplaces", "schedule"] as const;
export const PRICING_WORKSPACE_VIEWS = [
  ...PRICING_WORKSPACE_REVIEW_VIEWS,
  ...PRICING_WORKSPACE_RULE_VIEWS,
  ...PRICING_WORKSPACE_SETUP_VIEWS,
] as const;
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
export const PRICING_RULE_PATH_PATTERN = `${BUSINESS_PRICING_PATH}/rules/:ruleId`;
export const LEGACY_PRICING_RULE_PATH_PATTERN = "/app/settings/pricing/rules/:ruleId";

export function pricingRulePath(ruleId: string): string {
  return `${BUSINESS_PRICING_PATH}/rules/${ruleId}`;
}

export const PRICING_RULE_FORM_DEFAULT_VALUES: PricingRuleFormValues = {
  name: "",
  isEnabled: true,
  coversAllCards: true,
  gameKey: "",
  setCodes: [],
  rarities: [],
  finish: "any",
  conditions: [],
  languages: [],
  minBasePrice: null,
  maxBasePrice: null,
  minListingCount: null,
  maxListingCount: null,
  trendDays: 7,
  minTrendPercent: null,
  maxTrendPercent: null,
  startFrom: "orgMarket",
  fallbackInputs: [],
  adjustDirection: "none",
  adjustValue: null,
  adjustUnit: "percent",
  floorInput: null,
  minPrice: null,
  maxPrice: null,
  minMarginOverCostPercent: null,
  rounding: "none",
};

export const PRICING_RULE_TEMPLATES: readonly PricingRuleTemplate[] = [
  {
    key: "undercut",
    icon: IconTrendingDown,
    values: { adjustDirection: "lower", adjustValue: 5, adjustUnit: "percent", rounding: "ninetyNine" },
  },
  {
    key: "bulkMinimum",
    icon: IconCoins,
    values: { coversAllCards: false, maxBasePrice: 0.5, minPrice: 0.25 },
  },
  {
    key: "protectMargin",
    icon: IconShieldCheck,
    values: { minMarginOverCostPercent: 20 },
  },
  {
    key: "premiumFoils",
    icon: IconSparkles,
    values: { coversAllCards: false, finish: "foil", adjustDirection: "raise", adjustValue: 10, adjustUnit: "percent" },
  },
  { key: "scratch", icon: IconPencil, values: {} },
];
export const REPRICE_ALL_INVENTORY_SCOPE: RepriceScope = {};

export const INTAKE_HISTORY_PAGE: PageRequest = { page: 1, selected: null };

export const PRICE_CHANGE_TEXT_CLASS: Record<ValueChange["direction"], string> = {
  up: "text-success-foreground",
  down: "text-destructive",
  flat: "text-foreground/70",
};
