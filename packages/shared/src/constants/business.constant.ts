import type { SellPriceConfig } from "../interfaces/business.interface";
import {
  EMPTY_PRICING_RULE_MATCH,
  FALLBACK_PRICING_RULE_ID,
  FALLBACK_PRICING_RULE_NAME,
} from "./pricing-rules.constant";
import { DEFAULT_MARKETPLACE_PRICING } from "./marketplace-pricing.constant";
import { DEFAULT_PRICE_WARNING_SETTINGS } from "./price-warnings.constant";
import type {
  ActivityAction,
  BuylistConfig,
  BasicBusinessPermissionKey,
  BusinessPermissionGroup,
  BusinessPermissionKey,
  BusinessPermissions,
  IntakePayoutMethod,
  OrderSource,
} from "../interfaces/business.interface";

export const DEFAULT_BUYLIST_CONFIG: BuylistConfig = {
  minCardValue: 0,
  tiers: [
    { minPrice: 20, percent: 70 },
    { minPrice: 5, percent: 60 },
    { minPrice: 0, percent: 50 },
  ],
  bulkThreshold: 0.5,
  bulkOffer: 0.01,
  creditBonusPercent: 25,
};

export const BUYLIST_TIERS_MAX = 10;
export const BUYLIST_PRICE_MAX = 1_000_000;
export const BUYLIST_PERCENT_MAX = 100;
export const BUYLIST_CREDIT_BONUS_MAX = 200;
export const BUYLIST_PREVIEW_PRICES = [0.25, 2, 10, 50] as const;

export const BUSINESS_PERMISSION_KEYS = [
  "openIntake",
  "viewCosts",
  "editCosts",
  "acceptIntake",
  "cancelIntake",
  "setSellPrices",
  "managePricing",
  "manageListings",
  "manageCatalogs",
  "fulfilOrders",
  "completePicks",
  "cancelPicks",
  "assignPicks",
  "manageReservations",
  "viewSales",
  "runSpotChecks",
  "viewActivity",
] as const;

export const BUSINESS_BASIC_PERMISSION_KEYS = [
  "viewCosts",
  "acceptIntake",
  "fulfilOrders",
  "viewActivity",
] as const satisfies readonly BusinessPermissionKey[];

export const BUSINESS_PERMISSION_GROUPS: readonly BusinessPermissionGroup[] = [
  { stage: "intake", permissions: ["openIntake", "viewCosts", "editCosts", "acceptIntake", "cancelIntake"] },
  { stage: "pricing", permissions: ["setSellPrices", "managePricing"] },
  { stage: "listings", permissions: ["manageListings", "manageCatalogs"] },
  {
    stage: "orders",
    permissions: ["fulfilOrders", "completePicks", "cancelPicks", "assignPicks", "manageReservations"],
  },
  { stage: "reports", permissions: ["viewSales", "runSpotChecks", "viewActivity"] },
];

export const BUSINESS_PERMISSION_FOLLOWS: Partial<
  Record<BusinessPermissionKey, readonly BasicBusinessPermissionKey[]>
> = {
  editCosts: ["viewCosts"],
  cancelIntake: ["acceptIntake"],
  completePicks: ["fulfilOrders"],
  cancelPicks: ["fulfilOrders"],
  manageReservations: ["fulfilOrders"],
  viewSales: ["fulfilOrders", "viewCosts"],
};

export const BUSINESS_PERMISSION_REQUIRES: Partial<Record<BusinessPermissionKey, BusinessPermissionKey>> = {
  editCosts: "viewCosts",
  managePricing: "viewCosts",
  completePicks: "fulfilOrders",
  cancelPicks: "fulfilOrders",
  assignPicks: "fulfilOrders",
};

export const EMPLOYEE_TITLES_MAX = 20;
export const EMPLOYEE_TITLE_NAME_MAX_LENGTH = 40;

export const DEFAULT_BUSINESS_PERMISSIONS: BusinessPermissions = {
  openIntake: true,
  viewCosts: false,
  editCosts: false,
  acceptIntake: false,
  cancelIntake: false,
  setSellPrices: false,
  managePricing: false,
  manageListings: false,
  manageCatalogs: false,
  fulfilOrders: true,
  completePicks: true,
  cancelPicks: true,
  assignPicks: false,
  manageReservations: true,
  viewSales: true,
  runSpotChecks: true,
  viewActivity: false,
};

export const NEW_EMPLOYEE_TITLE_PERMISSIONS: BusinessPermissions = {
  openIntake: false,
  viewCosts: false,
  editCosts: false,
  acceptIntake: false,
  cancelIntake: false,
  setSellPrices: false,
  managePricing: false,
  manageListings: false,
  manageCatalogs: false,
  fulfilOrders: false,
  completePicks: false,
  cancelPicks: false,
  assignPicks: false,
  manageReservations: false,
  viewSales: false,
  runSpotChecks: false,
  viewActivity: false,
};

export const INTAKE_PAYOUT_METHODS: readonly IntakePayoutMethod[] = [
  "cash",
  "credit",
];
export const INTAKE_COLLECTION_NAME_PREFIX = "Intake:";
export const INTAKE_COLLECTION_NAME_SUFFIX_ROOM = 5;
export const INTAKE_LANG_MAX_LENGTH = 10;
export const INTAKE_TEXT_MAX_LENGTH = 120;
export const INTAKE_NOTES_MAX_LENGTH = 1000;
export const INTAKE_LOTS_LIST_LIMIT = 200;

export const ORDER_SOURCES: readonly OrderSource[] = [
  "tcgplayer",
  "shopify",
  "generic",
];
export const ORDER_NAME_MAX_LENGTH = 120;
export const ORDER_LINES_MAX = 2000;
export const ORDER_LINE_QUANTITY_MAX = 999;
export const ORDER_LINE_TEXT_MAX_LENGTH = 200;
export const ORDER_LINE_PRODUCT_ID_MAX = 2_147_483_647;
export const ORDER_LINE_IDENTIFYING_FIELDS = ["name", "tcgplayerId", "cardmarketId"] as const;
export const ORDER_LINE_TCGPLAYER_ID_LABEL = "TCGplayer";
export const ORDER_LINE_CARDMARKET_ID_LABEL = "Cardmarket";
export const ORDER_LINE_PRODUCT_ID_LABEL_SEPARATOR = " · ";

export const ORDER_IMPORT_HEADER_ALIASES = {
  name: ["product name", "card name", "name", "title", "card", "product"],
  setCode: ["set code", "edition code", "set id"],
  setName: ["set", "set name", "edition", "expansion"],
  collectorNumber: [
    "number",
    "collector number",
    "card number",
    "collector #",
    "card #",
  ],
  condition: ["condition"],
  foil: ["foil", "printing", "finish"],
  quantity: ["quantity", "qty", "count", "order quantity"],
  unitPrice: ["price", "unit price", "price each", "sold price", "sale price"],
  orderRef: ["order #", "order number", "order", "order label", "order id"],
  language: ["language", "lang", "card language", "sprache", "langue"],
  tcgplayerId: [
    "tcgplayer id",
    "tcgplayer product id",
    "tcgplayer productid",
    "tcgplayer_id",
    "tcgplayerid",
    "product id",
    "productid",
  ],
  tcgplayerSkuId: ["skuid", "sku id", "tcgplayer sku", "tcgplayer sku id", "tcgplayer skuid"],
  cardmarketId: [
    "cardmarket id",
    "cardmarket product id",
    "cardmarket_id",
    "cardmarketid",
    "idproduct",
    "mkm id",
    "mkm product id",
  ],
} as const;

export const TCGPLAYER_PULL_SHEET_FOOTER_PATTERN = /^orders contained in pull sheet/i;

export const SHOPIFY_ORDER_HEADERS = {
  orderRef: "name",
  name: "lineitem name",
  quantity: "lineitem quantity",
  unitPrice: "lineitem price",
} as const;

export const TCGPLAYER_DETECT_HEADERS: readonly string[] = [
  "product line",
  "skuid",
  "sku id",
  "tcgplayer id",
];

export const ORDER_CONDITION_PATTERNS: readonly {
  pattern: RegExp;
  condition: "NM" | "LP" | "MP" | "HP" | "DMG";
}[] = [
  { pattern: /\b(near mint|nm|mint)\b/i, condition: "NM" },
  { pattern: /\b(lightly played|light played|excellent|lp|ex)\b/i, condition: "LP" },
  { pattern: /\b(heavily played|hp|poor)\b/i, condition: "HP" },
  { pattern: /\b(damaged|dmg)\b/i, condition: "DMG" },
  { pattern: /\b(moderately played|played|mp|good)\b/i, condition: "MP" },
];

export const ORDER_FOIL_PATTERN = /\bfoil\b/i;
export const ORDER_CONDITION_FOIL_PATTERN = /foil\b/i;
export const ORDER_LINE_SET_CODE_PREFIX_PATTERN = /^[A-Z]{1,5}\d{0,3}[a-z]?(?::\s+|\s+-\s+)(?=\S)/;
export const ORDER_NON_FOIL_PATTERN = /\b(non[- ]?foil|normal|nonfoil)\b/i;

export const CARD_PRICE_CHANGE_SOURCES = ["reprice", "autoReprice", "newCard", "manual"] as const;

export const CARD_PRICE_CHANGES_PAGE_SIZE = 50;

export const ACTIVITY_ACTIONS = [
  "card.corrected",
  "card.deleted",
  "cards.deleted",
  "cards.moved",
  "cards.sellPriceSet",
  "cards.repriced",
  "cards.cleared",
  "cards.condition",
  "collection.deleted",
  "cost.set",
  "intake.created",
  "intake.accepted",
  "intake.cancelled",
  "intake.transferred",
  "intake.collectionChanged",
  "intake.reopened",
  "order.created",
  "order.updated",
  "order.fulfilled",
  "order.cancelled",
  "order.reopened",
  "order.assigned",
  "order.sortPresetCreated",
  "order.sortPresetReused",
  "order.sorterPickCreated",
  "order.sorterPickApplied",
  "order.sorterPickPresetsCleaned",
  "accuracy.completed",
  "device.serviced",
  "business.settings",
  "catalog.created",
  "catalog.updated",
  "shopLogo.updated",
  "catalog.deleted",
  "lookingForList.updated",
  "trade.recorded",
  "reservation.collected",
  "reservation.released",
  "reservation.reopened",
  "guest.blocked",
  "guest.unblocked",
  "guest.reported",
  "employeeTitle.created",
  "employeeTitle.updated",
  "employeeTitle.deleted",
] as const;

export const ACTIVITY_PAGE_SIZE = 50;
export const ACTIVITY_PAGE_SIZE_MAX = 200;

export const DEVICE_ALERT_TYPES = [
  "jam",
  "error",
  "timeout",
  "restart",
  "feeder_empty",
  "offline",
  "maintenance",
] as const;
export const DEVICE_RECENT_ALERTS_LIMIT = 5;
export const DEVICE_ALERTS_LIST_LIMIT = 50;
export const DEVICE_MAINTENANCE_INTERVAL_MIN = 100;
export const DEVICE_MAINTENANCE_INTERVAL_MAX = 10_000_000;
export const DEVICE_MAINTENANCE_DUE_RATIO = 0.9;

export const ACCURACY_SAMPLE_SIZES = [20, 50, 100] as const;
export const ACCURACY_DEFAULT_SAMPLE_SIZE = 50;
export const ACCURACY_CHECKS_LIST_LIMIT = 50;
export const ACCURACY_CONFIDENCE_Z = 1.96;

export const INVENTORY_HISTORY_DAYS = 90;

export const ACTIVITY_ACTION_KEYS: Record<ActivityAction, string> = {
  "card.corrected": "cardCorrected",
  "card.deleted": "cardDeleted",
  "cards.deleted": "cardsDeleted",
  "cards.moved": "cardsMoved",
  "cards.sellPriceSet": "cardsSellPriceSet",
  "cards.repriced": "cardsRepriced",
  "cards.cleared": "cardsCleared",
  "cards.condition": "cardsCondition",
  "collection.deleted": "collectionDeleted",
  "cost.set": "costSet",
  "intake.created": "intakeCreated",
  "intake.accepted": "intakeAccepted",
  "intake.cancelled": "intakeCancelled",
  "intake.transferred": "intakeTransferred",
  "intake.collectionChanged": "intakeCollectionChanged",
  "intake.reopened": "intakeReopened",
  "order.created": "orderCreated",
  "order.updated": "orderUpdated",
  "order.fulfilled": "orderFulfilled",
  "order.cancelled": "orderCancelled",
  "order.reopened": "orderReopened",
  "order.assigned": "orderAssigned",
  "order.sortPresetCreated": "orderSortPresetCreated",
  "order.sortPresetReused": "orderSortPresetReused",
  "order.sorterPickCreated": "orderSorterPickCreated",
  "order.sorterPickApplied": "orderSorterPickApplied",
  "order.sorterPickPresetsCleaned": "orderSorterPickPresetsCleaned",
  "accuracy.completed": "accuracyCompleted",
  "device.serviced": "deviceServiced",
  "business.settings": "businessSettings",
  "catalog.created": "catalogCreated",
  "catalog.updated": "catalogUpdated",
  "shopLogo.updated": "shopLogoUpdated",
  "catalog.deleted": "catalogDeleted",
  "lookingForList.updated": "lookingForListUpdated",
  "trade.recorded": "tradeRecorded",
  "reservation.collected": "reservationCollected",
  "reservation.released": "reservationReleased",
  "reservation.reopened": "reservationReopened",
  "guest.blocked": "guestBlocked",
  "guest.unblocked": "guestUnblocked",
  "guest.reported": "guestReported",
  "employeeTitle.created": "employeeTitleCreated",
  "employeeTitle.updated": "employeeTitleUpdated",
  "employeeTitle.deleted": "employeeTitleDeleted",
};
export const BUSINESS_LIST_SEARCH_PARAM = "q";
export const BUSINESS_LIST_STATUS_PARAM = "status";
export const INTAKE_LOT_STATUSES = ["open", "accepted", "cancelled"] as const;
export const FULFILMENT_ORDER_STATUSES = ["open", "fulfilled", "cancelled"] as const;
export const FULFILMENT_ORDER_READY_FILTER = "ready";
export const FULFILMENT_ORDER_LIST_FILTERS = [
  ...FULFILMENT_ORDER_STATUSES,
  FULFILMENT_ORDER_READY_FILTER,
] as const;
export const FULFILMENT_ORDER_ASSIGNEE_PARAM = "assignee";
export const FULFILMENT_ORDER_ASSIGNED_TO_ME = "me";
export const PICK_ASSIGNMENT_STATES = ["unassigned", "mine", "someoneElse"] as const;
export const BUSINESS_LIST_SEARCH_MAX_LENGTH = 100;
export const PAGED_LIST_DEFAULT_SIZE = 20;
export const PAGED_LIST_MAX_SIZE = 100;

export const ORDER_BULK_ACTIONS = ["allocate", "cancel", "delete"] as const;

export const ORDER_BULK_ACTION_MAX = 200;

export const ORDER_SUBSTITUTE_DIFFERENCES = ["printing", "condition", "finish", "language"] as const;

export const ORDER_SUBSTITUTES_LIMIT = 12;

export const ORDER_SUBSTITUTE_PRINTING_DIFFERENCE_COST = 4;

export const ORDER_SUBSTITUTE_FINISH_DIFFERENCE_COST = 3;

export const ORDER_SUBSTITUTE_LANGUAGE_DIFFERENCE_COST = 3;

export const ORDER_SUBSTITUTE_WORSE_CONDITION_EXTRA_COST = 0.5;

export const ORDERS_CHANGED_EVENT = "orders_changed";
export const ORDER_PICK_PROGRESS_REFRESH_MS = 3_000;
export const ORDER_PICK_PROGRESS_REFRESH_KEY = "pick-progress";
export const ORDER_PICKED_CARDS_MAX_ORDERS = 100;

export const PICK_LIST_CHANGED_EVENT = "pick_list_changed";
export const ORDER_PICKS_PATH = "/app/orders/pick";
export const ORDER_BATCH_PICK_PATH = `${ORDER_PICKS_PATH}/batch`;
export const ORDER_PICK_SEARCH_PARAM = "order";
export const ORDER_PICK_ORG_SEARCH_PARAM = "org";
export const ORDER_PICK_LINK_MAX_ORDERS = 50;

export const BUSINESS_OVERVIEW_LATEST_ITEMS = 4;
export const BUSINESS_OVERVIEW_SALES_DAYS = 30;

export const PRICE_MARKUP_PERCENT_MIN = -90;
export const PRICE_MARKUP_PERCENT_MAX = 1000;
export const SELL_PRICE_MODES = ["default", "markup", "fixed"] as const;
export const SELL_PRICE_FORM_MODES = ["default", "fixed"] as const;
export const CARD_COST_MODES = ["each", "spread"] as const;
export const DEFAULT_SELL_PRICE_CONFIG: SellPriceConfig = {
  rules: [],
  fallbackRule: {
    id: FALLBACK_PRICING_RULE_ID,
    name: FALLBACK_PRICING_RULE_NAME,
    isEnabled: true,
    match: EMPTY_PRICING_RULE_MATCH,
    price: {
      inputs: ["orgMarket"],
      adjustPercent: 0,
      adjustAmount: 0,
      floorInput: null,
      minPrice: null,
      maxPrice: null,
      minMarginOverCostPercent: null,
      rounding: "none",
    },
  },
  autoRepriceAfterPriceSync: false,
  priceWarnings: DEFAULT_PRICE_WARNING_SETTINGS,
  marketplaces: DEFAULT_MARKETPLACE_PRICING,
  rulesUpdatedAt: null,
  lastRepricedAt: null,
  lastAutoReprice: null,
};

export const BUY_SOURCE_TYPES = ["customer", "vendor", "opened"] as const;
export const SALE_CHANNELS = ["pick", "reservation", "trade"] as const;
export const SALES_REPORT_PAGE_SIZE = 50;
export const SALES_REPORT_EXPORT_MAX_ROWS = 50_000;
export const SALES_REPORT_FROM_PARAM = "from";
export const SALES_REPORT_TO_PARAM = "to";
export const SALES_REPORT_BUY_PARAM = "buy";

export const BUSINESS_STAGES = ["intake", "pricing", "listings", "orders", "reports"] as const;

export const BUSINESS_AGING_STOCK_DAYS = 90;

export const BUSINESS_OVERVIEW_RECENT_SALES = 5;
