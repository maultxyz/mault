import type { ValueChange } from "@magic-vault/shared";
import type { TextTone } from "@/lib/interfaces/ui";
import type { OrderDecklistFormValues, OrderEditFormValues } from "@magic-vault/shared";
import type { PricingRuleTemplateKey, RepriceScope } from "@magic-vault/shared";
import type {
  AccuracyCheckStatus,
  BuySourceType,
  BuyStartFormValues,
  BusinessOverviewTaskKey,
  BusinessStage,
  CardReservationBulkAction,
  CardReservationStage,
  FulfilmentOrderStatus,
  IntakeLotStatus,
} from "@magic-vault/shared";
import { SPACING } from "@/lib/constants/theme";
import type { BusinessSplitRecordKind, BusinessTip } from "@/lib/interfaces/business";
import type { IconName, PillProps } from "@/lib/interfaces/ui";

export const BUSINESS_QUERY_KEY = ["business"] as const;
export const BUSINESS_ORDERS_QUERY_KEY = [...BUSINESS_QUERY_KEY, "orders"] as const;
export const BUSINESS_INTAKE_QUERY_KEY = [...BUSINESS_QUERY_KEY, "intake"] as const;
export const BUSINESS_INTAKE_REVIEW_QUERY_KEY = [...BUSINESS_INTAKE_QUERY_KEY, "review"] as const;
export const BUSINESS_PICK_STATUS_PARAM = "pickStatus";
export const ACTIVE_PICK_BATCH_MIN_ORDERS = 2;
export const BUSINESS_CARD_PRICING_QUERY_KEY = [...BUSINESS_QUERY_KEY, "card-pricing"] as const;
export const BUSINESS_LIST_PAGE_SIZE = 30;
export const INTAKE_LOT_CARDS_PAGE_SIZE = 50;
export const BUSINESS_OVERVIEW_VIEW = "overview";
export const BUSINESS_INTAKE_VIEW = "intake";
export const BUSINESS_PICKS_VIEW = "picks";
export const PICK_ASSIGNEE_UNASSIGNED_VALUE = "unassigned";
export const BUSINESS_RESERVATIONS_VIEW = "reservations";
export const BUSINESS_SALES_VIEW = "sales";
export const BUSINESS_CATALOGS_VIEW = "catalogs";
export const BUSINESS_PRICING_PATH = "/business/pricing";
export const BUSINESS_TAB_PATHNAME = "/buy-and-sell";
export const BUSINESS_PRICING_VIEW = "pricing";
export const BUSINESS_LISTINGS_VIEW = "listings";
export const BUSINESS_LABELS_VIEW = "labels";
export const BUSINESS_ACCURACY_VIEW = "accuracy";
export const BUSINESS_STAFF_VIEW = "staff";
export const STOCK_VALUE_CHART_MIN_POINTS = 2;
export const STAFF_ACTIVITY_ALL = "all";
export const INTAKE_RECEIPT_FILE_NAME_PREFIX = "receipt";
export const BUSINESS_ACCURACY_START_PATH = "/business/accuracy-start";
export const BUSINESS_ACCURACY_CHECK_PATH = "/business/accuracy-check/[guid]";
export const BUSINESS_ACCURACY_QUERY_KEY = [...BUSINESS_QUERY_KEY, "accuracy"] as const;
export const ACCURACY_STATUS_TONES: Record<AccuracyCheckStatus, NonNullable<PillProps["tone"]>> = {
  open: "info",
  completed: "success",
};
export const ACCURACY_STAT_TILE_COUNT = 6;
export const ACCURACY_PROGRESS_TILE_COUNT = 4;
export const ACCURACY_MISSING_VALUE_TEXT = "-";
export const BUSINESS_STAGE_VIEWS = {
  intake: [BUSINESS_INTAKE_VIEW],
  pricing: [BUSINESS_PRICING_VIEW],
  listings: [BUSINESS_LISTINGS_VIEW, BUSINESS_CATALOGS_VIEW, BUSINESS_LABELS_VIEW],
  orders: [BUSINESS_PICKS_VIEW, BUSINESS_RESERVATIONS_VIEW],
  reports: [BUSINESS_SALES_VIEW, BUSINESS_STAFF_VIEW, BUSINESS_ACCURACY_VIEW],
} as const satisfies Record<BusinessStage, readonly string[]>;
export const BUSINESS_STAGE_ICONS = {
  intake: "coins",
  pricing: "tag",
  listings: "store",
  orders: "checkAll",
  reports: "stats",
} as const satisfies Record<BusinessStage, IconName>;
export const BUSINESS_VIEWS = [
  BUSINESS_OVERVIEW_VIEW,
  BUSINESS_INTAKE_VIEW,
  BUSINESS_LISTINGS_VIEW,
  BUSINESS_CATALOGS_VIEW,
  BUSINESS_LABELS_VIEW,
  BUSINESS_PICKS_VIEW,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_SALES_VIEW,
  BUSINESS_STAFF_VIEW,
  BUSINESS_ACCURACY_VIEW,
] as const;
export const BUSINESS_FEATURE_GATED_VIEWS: readonly (typeof BUSINESS_VIEWS)[number][] = [
  BUSINESS_LISTINGS_VIEW,
  BUSINESS_LABELS_VIEW,
  BUSINESS_STAFF_VIEW,
  BUSINESS_ACCURACY_VIEW,
];
export const BUSINESS_SALES_QUERY_KEY = [...BUSINESS_QUERY_KEY, "sales"] as const;
export const BUSINESS_INVENTORY_MARGIN_QUERY_KEY = [...BUSINESS_QUERY_KEY, "inventory-margin"] as const;
export const SALES_RANGES = ["7", "30", "90", "all"] as const;
export const SALES_CUSTOM_RANGE = "custom";
export const SALES_RANGES_WITH_CUSTOM = [...SALES_RANGES, SALES_CUSTOM_RANGE] as const;
export const SALES_CUSTOM_RANGE_INITIAL_DAYS = 30;
export const SALES_RANGE_DAYS: Record<(typeof SALES_RANGES)[number], number | null> = {
  "7": 7,
  "30": 30,
  "90": 90,
  all: null,
};
export const SALES_DEFAULT_RANGE: (typeof SALES_RANGES)[number] = "30";
export const BUSINESS_OVERVIEW_QUERY_KEY = [...BUSINESS_QUERY_KEY, "overview"] as const;
export const MARKETPLACE_PRICE_UPDATES_QUERY_KEY = [...BUSINESS_QUERY_KEY, "marketplace-price-updates"] as const;
export const AUTO_REPRICE_ALERT_QUERY_KEY = [...BUSINESS_QUERY_KEY, "auto-reprice-alert"] as const;
export const PRICE_WARNINGS_QUERY_KEY = [...BUSINESS_QUERY_KEY, "price-warnings"] as const;
export const PRICE_CHANGES_QUERY_KEY = [...BUSINESS_QUERY_KEY, "price-changes"] as const;
export const BUSINESS_TASK_ICONS = {
  readyForPickup: "bookmark",
  readyToComplete: "checkAll",
  toPull: "upload",
  takeDown: "download",
  heldPrices: "clock",
  priceWarnings: "warning",
  noPrice: "tag",
  priceUpdates: "refresh",
  readyToList: "flag",
} as const satisfies Record<BusinessOverviewTaskKey, IconName>;
export const BUSINESS_RESERVATIONS_QUERY_KEY = [...BUSINESS_QUERY_KEY, "reservations"] as const;
export const CARD_RESERVATION_ACTION_COLLECT = "collect";
export const CARD_RESERVATION_ACTION_RELEASE = "release";
export const CARD_RESERVATION_ACTION_REOPEN = "reopen";
export const CARD_RESERVATION_STAGE_TONES: Record<CardReservationStage, NonNullable<PillProps["tone"]>> = {
  readyForPickup: "success",
  beingPicked: "info",
  toPull: "warning",
  waiting: "neutral",
  collected: "success",
  cancelled: "neutral",
  released: "neutral",
  expired: "neutral",
  unavailable: "destructive",
};
export const PICK_WALK_ORDERS_SEPARATOR = ",";
export const PICK_WALK_NEXT_CARD_WIDTH = 104;
export const ORDER_LINE_ACTION_SUBSTITUTE = "substitute";
export const ORDER_LINE_ACTION_REMOVE = "remove";
export const ORDER_ACTION_REALLOCATE = "reallocate";
export const ORDER_ACTION_CANCEL = "cancel";
export const ORDER_ACTION_DELETE = "delete";
export const ORDER_ACTION_REOPEN = "reopen";
export const BUY_START_DEFAULT_VALUES: BuyStartFormValues = {
  sourceType: "customer",
  name: "",
  contact: "",
  notes: "",
  collectionGuid: "",
  storageLocationGuid: "",
};
export const BUY_NO_STORAGE_LOCATION_OPTION = "none";
export const BUY_SOURCE_ICONS: Record<BuySourceType, IconName> = {
  customer: "account",
  vendor: "store",
  opened: "sparkles",
};
export const ORDER_DECKLIST_DEFAULT_VALUES: OrderDecklistFormValues = { name: "", decklist: "", salesChannel: null };
export const ORDER_ACTION_SALES_CHANNEL = "salesChannel";
export const ORDER_ACTION_PACKING_SLIP = "packingSlip";
export const ORDER_ACTION_EDIT = "edit";
export const ORDER_ACTION_PULL_SHEET = "pullSheet";
export const ORDER_ACTION_COPY_LIST = "copyList";
export const CARD_RESERVATION_BULK_MENU_ACTIONS = ["collect", "reopen", "release"] as const satisfies readonly CardReservationBulkAction[];
export const ORDER_BULK_ACTION_COMPLETE = "complete";
export const ORDER_BULK_ACTION_ASSIGN = "assign";
export const ORDER_BULK_ACTION_PACKING_SLIPS = "packingSlips";
export const ORDER_BULK_ACTION_ALLOCATE = "allocate";
export const ORDER_BULK_ACTION_CANCEL = "cancel";
export const ORDER_BULK_ACTION_DELETE = "delete";
export const PICK_IMPORT_TEMPLATE_TYPE = "orders";
export const PICK_IMPORT_AUTOMATIC_LAYOUT = "automatic";
export const PICK_IMPORT_SHOWN_ORDERS_STEP = 20;
export const PICK_IMPORT_COMPOSITION_KEYS = {
  reference: "reference",
  "master-detail": "masterdetail",
  single: "single",
} as const;
export const PICK_ASSIGN_NOBODY = "nobody";
export const PICK_WALK_VIEWS = ["location", "order"] as const;
export const ORDER_EDIT_DEFAULT_VALUES: OrderEditFormValues = { name: "", salesChannel: null, lines: [], cardsToAdd: "" };
export const FILE_NAME_UNSAFE_CHARACTERS = /[\\/:*?"<>|]+/g;
export const BUSINESS_STATUS_TONES: Record<IntakeLotStatus | FulfilmentOrderStatus, NonNullable<PillProps["tone"]>> = {
  open: "info",
  accepted: "success",
  fulfilled: "success",
  cancelled: "neutral",
};
export const INTAKE_STATUS_ICONS: Record<IntakeLotStatus, IconName> = {
  open: "clock",
  accepted: "check",
  cancelled: "close",
};
export const BUSINESS_LIST_SKELETON_ROWS = 5;
export const BUSINESS_LIST_SEARCH_DEBOUNCE_MS = 300;

export const BUSINESS_TIPS_TOPICS = ["overview", "buys", "picks", "reservations", "sales", "catalogs", "scanBuy"] as const;

export const BUSINESS_TIPS: Record<(typeof BUSINESS_TIPS_TOPICS)[number], BusinessTip[]> = {
  overview: [
    { key: "what", icon: "store" },
    { key: "attention", icon: "warning" },
    { key: "sales", icon: "stats" },
    { key: "sections", icon: "menu" },
  ],
  buys: [
    { key: "start", icon: "plus" },
    { key: "offer", icon: "coins" },
    { key: "adjust", icon: "edit" },
    { key: "finish", icon: "check" },
    { key: "performance", icon: "trophy" },
    { key: "moveIntoStock", icon: "storage" },
  ],
  picks: [
    { key: "create", icon: "plus" },
    { key: "together", icon: "group" },
    { key: "walk", icon: "storage" },
    { key: "phone", icon: "camera" },
    { key: "complete", icon: "checkAll" },
  ],
  reservations: [
    { key: "lists", icon: "menu" },
    { key: "stages", icon: "clock" },
    { key: "pull", icon: "checkAll" },
    { key: "pickedUp", icon: "check" },
    { key: "release", icon: "close" },
  ],
  sales: [
    { key: "filters", icon: "filter" },
    { key: "totals", icon: "coins" },
    { key: "profit", icon: "stats" },
    { key: "list", icon: "menu" },
  ],
  catalogs: [
    { key: "create", icon: "store" },
    { key: "share", icon: "qrCode" },
    { key: "manage", icon: "edit" },
  ],
  scanBuy: [
    { key: "start", icon: "plus" },
    { key: "scan", icon: "camera" },
    { key: "line", icon: "coins" },
    { key: "finish", icon: "check" },
  ],
};

export const BUSINESS_SPLIT_RECORD_KIND_BY_VIEW: Partial<Record<(typeof BUSINESS_VIEWS)[number], BusinessSplitRecordKind>> = {
  [BUSINESS_INTAKE_VIEW]: "intake",
  [BUSINESS_PICKS_VIEW]: "pick",
};

export const BUSINESS_SPLIT_EMPTY_ICONS: Record<BusinessSplitRecordKind, IconName> = {
  intake: "coins",
  pick: "checkAll",
};

export const BUSINESS_TIPS_TOPIC_BY_VIEW: Partial<
  Record<(typeof BUSINESS_VIEWS)[number], (typeof BUSINESS_TIPS_TOPICS)[number]>
> = {
  [BUSINESS_OVERVIEW_VIEW]: "overview",
  [BUSINESS_INTAKE_VIEW]: "buys",
  [BUSINESS_PICKS_VIEW]: "picks",
  [BUSINESS_RESERVATIONS_VIEW]: "reservations",
  [BUSINESS_SALES_VIEW]: "sales",
  [BUSINESS_CATALOGS_VIEW]: "catalogs",
};
export const BUSINESS_OVERVIEW_BAND_GAP = SPACING.xxl + SPACING.lg;
export const BUSINESS_OVERVIEW_SECTION_GAP = SPACING.xl;
export const BUSINESS_OVERVIEW_SKELETON_SALES_TILE_COUNT = 2;
export const BUSINESS_OVERVIEW_SKELETON_TODO_ROW_COUNT = 2;
export const LISTINGS_SKELETON_TILE_COUNT = 3;
export const LISTINGS_SKELETON_MARKETPLACE_ROW_COUNT = 3;
export const SALE_ACTION_CARD = "card";
export const SALE_ACTION_INTAKE = "intake";
export const SALE_ACTION_PICK = "pick";

export const REPRICE_ROUTE = "/business/reprice";
export const REPRICE_QUERY_KEY = [...BUSINESS_QUERY_KEY, "reprice"] as const;
export const REPRICE_ALL_INVENTORY_SCOPE: RepriceScope = {};
export const PRICING_PIPELINE_QUERY_KEY = [...BUSINESS_QUERY_KEY, "pricing-pipeline"] as const;
export const CARD_SELL_PRICES_QUERY_KEY = [...BUSINESS_QUERY_KEY, "card-sell-prices"] as const;
export const PRICING_RULE_ROUTE = "/business/pricing-rule";
export const PRICING_RULE_TEMPLATE_ICONS: Record<PricingRuleTemplateKey, IconName> = {
  undercut: "arrowDown",
  bulkMinimum: "coins",
  protectMargin: "check",
  premiumFoils: "sparkles",
  scratch: "edit",
};
export const PRICING_RULE_NEW_ID = "new";
export const PRICING_RULE_ANY_GAME_OPTION = "any";
export const REPRICE_ALL_COLLECTIONS_OPTION = "all";
export const NO_PRICED_COLLECTIONS: readonly string[] = [];
export const PRICING_RULE_NO_INPUT_OPTION = "none";
export const PRICING_RULE_COST_FLOOR_OPTION = "cost";
export const PRICING_TEST_DEBOUNCE_MS = 250;
export const PRICING_TEST_THUMBNAIL_WIDTH = 48;
export const PRICE_REVIEW_ROUTE = "/business/price-review";
export const PRICE_WARNINGS_REVIEW_VIEW = "review";
export const PRICE_UPDATES_REVIEW_VIEW = "updates";
export const PRICE_REVIEW_VIEWS = [
  PRICE_WARNINGS_REVIEW_VIEW,
  "held",
  "noPrice",
  "atLimit",
  PRICE_UPDATES_REVIEW_VIEW,
] as const;
export const SET_PRICES_ROUTE = "/business/set-prices";
export const REPRICE_UNDO_TOAST_DURATION_MS = 15_000;
export const PRICING_UPDATES_TAB = "updates";
export const PRICING_CHANGES_TAB = "changes";
export const PRICE_WARNINGS_PARAM_VALUE = "1";
export const PRICING_SETTINGS_TABS = ["selling", "buying", "market", PRICING_CHANGES_TAB] as const;
export const PRICE_UPDATES_TOAST_DURATION_MS = 10_000;

export const PRICE_CHANGE_TONE: Record<ValueChange["direction"], TextTone> = {
  up: "success",
  down: "destructive",
  flat: "default",
};

export const PRICE_CHANGE_ARROW: Record<ValueChange["direction"], string> = {
  up: "↑",
  down: "↓",
  flat: "→",
};
export const LISTED_CARDS_ROUTE = "/business/listed-cards";
export const LISTED_CARDS_FILTER_ALL = "all";
export const LISTED_CARDS_SKELETON_ROW_COUNT = 6;
export const PICK_IMPORT_ROUTE = "/business/pick-import";

export const EMPLOYEE_TITLE_ROUTE = "/settings/employee-title";
