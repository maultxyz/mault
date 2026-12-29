import { sql } from "drizzle-orm";
import type { OrgRole } from "@magic-vault/shared";
import type { BusinessResult } from "../interfaces/business";

export const BUSINESS_UPGRADE_MESSAGE =
  "Buy and sell is not part of your plan. Higher plans include it.";
export const BUSINESS_FORBIDDEN_MESSAGE =
  "Your organization role doesn't allow this.";
export const EMPLOYEE_TITLE_OWNER_ONLY_MESSAGE = "Only owners can change employee titles.";
export const EMPLOYEE_TITLE_INVALID_MESSAGE = "Invalid employee title.";
export const EMPLOYEE_TITLE_NOT_FOUND_MESSAGE = "Employee title not found.";
export const EMPLOYEE_TITLE_NAME_TAKEN_MESSAGE = "Another employee title already has this name.";
export const EMPLOYEE_TITLES_LIMIT_MESSAGE = "You've reached the limit of employee titles.";
export const BUSINESS_MANAGER_ROLES: OrgRole[] = ["owner", "admin"];
export const DEVICE_LAST_SEEN_THROTTLE_MS = 60_000;
export const INVENTORY_SNAPSHOT_INTERVAL_MS = 60 * 60 * 1000;
export const INVENTORY_SNAPSHOT_STARTUP_DELAY_MS = 2 * 60 * 1000;
export const ALERT_EMBED_COLOR = 0xed4245;
export const MAINTENANCE_EMBED_COLOR = 0xfee75c;
export const COST_UPDATE_CHUNK_SIZE = 2000;

export const SPOT_CHECK_NOT_FOUND_MESSAGE = "Spot check not found.";
export const SORTER_NOT_FOUND_MESSAGE = "Sorter not found.";
export const INTAKE_LOT_NOT_FOUND_MESSAGE = "Intake lot not found.";
export const PICK_NOT_FOUND_MESSAGE = "Pick not found.";
export const PICK_ASSIGNED_TO_SOMEONE_ELSE_MESSAGE =
  "This pick is assigned to someone else. Ask an owner or admin to reassign it.";
export const PICK_ASSIGNEE_NOT_ALLOWED_MESSAGE = "That person can't be assigned picks.";
export const PICK_ASSIGNMENT_FORBIDDEN_MESSAGE = "Only owners and admins can assign picks to other people.";
export const SHOP_CATALOG_NOT_FOUND_MESSAGE = "Shop catalog not found.";
export const SHOP_LOGO_NOT_FOUND_MESSAGE = "Logo not found";
export const SHOP_PHOTO_MISSING_MESSAGE = "Choose a photo to upload.";
export const SHOP_PHOTO_TYPE_MESSAGE = "Upload a JPEG, PNG or WebP photo.";
export const SHOP_PHOTO_TOO_LARGE_MESSAGE = "That photo is too large. Upload one under 10 MB.";
export const SHOP_PHOTO_UNREADABLE_MESSAGE = "That file isn't a photo we can read.";
export const SHOP_CATALOG_INVALID_MESSAGE = "Invalid shop catalog.";
export const SHOP_CATALOG_SOURCES_INVALID_MESSAGE =
  "A collection or storage location in this catalog no longer exists.";

export const BUSINESS_UPGRADE_REQUIRED_RESULT: BusinessResult = {
  success: false,
  message: BUSINESS_UPGRADE_MESSAGE,
  upgradeRequired: true,
};

export const PRICE_CHANGE_HISTORY_DISABLED_RESULT: BusinessResult = {
  success: false,
  message: "Price change history is not available yet.",
};

export const AUTO_REPRICE_ALERT_INVALID_RESULT: BusinessResult = {
  success: false,
  message: "Invalid repricing run.",
};

export const NO_AUTO_REPRICE_ALERT_RESULT: BusinessResult = { success: true, data: null };

export const BUSINESS_FORBIDDEN_RESULT: BusinessResult = {
  success: false,
  message: BUSINESS_FORBIDDEN_MESSAGE,
};

export const ORDER_SUBSTITUTE_CANDIDATES_SCANNED = 200;
export const ORDER_LINE_TCGPLAYER_KEY_PREFIX = "tcgplayer:";
export const ORDER_LINE_CARDMARKET_KEY_PREFIX = "cardmarket:";
export const ORDER_LINE_CARD_KEY_SEPARATOR = ":";
export const ORDER_LINE_CARD_KEY_TOKEN_BACK_SEPARATOR = "|";
export const ORDER_LINE_CARD_NAME_FACE_SEPARATOR = " // ";
export const CARD_SET_NAME_KEY_SQL = sql`regexp_replace(lower(cc.card_set_name), '[^a-z0-9]', '', 'g')`;
export const CARD_FINISH_KEY_SQL = sql`concat_ws('|', COALESCE(cc.is_foil, false), COALESCE(cc.foil_type, ''), COALESCE(cc.stamp, ''))`;

export const INVENTORY_MARGIN_CACHE_TTL_MS = 120_000;
export const INVENTORY_MARGIN_CACHE_MAX_ENTRIES = 500;
export const INVENTORY_MARGIN_MIN_MS_BETWEEN_LOADS = 15_000;
export const ISO_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const ORDER_PICK_PROGRESS_PATH_PATTERN = /\/orders\/(?:[^/]+\/picked|picked-cards)$/;

export const ORDER_PATHS_WITHOUT_RESERVATION_CHANGES_PATTERN =
  /\/orders\/(?:[^/]+\/(?:picked|assignee|order-bins)|picked-cards|bulk-assignee)$/;

export const PICK_ALREADY_OPEN_MESSAGE = "This pick is already open.";
export const PICK_SOLD_CARDS_NOT_KEPT_MESSAGE =
  "This pick was completed before Mault kept its sold cards, so they can't be put back. Create a new pick instead.";
export const PICK_RESERVATIONS_CLOSED_MESSAGE =
  "The reservations of this pick are closed. Reopen the reservation, then create a new pick for it.";
export const REOPEN_COLLECTION_GONE_MESSAGE =
  "The collection these cards came from was deleted, so they can't be put back.";

export const INTAKE_NOT_CANCELLED_MESSAGE = "Only a cancelled intake can be reopened.";
export const INTAKE_COLLECTION_HAS_OPEN_LOT_MESSAGE =
  "That collection already has an open intake. Finish or cancel it first.";
export const INTAKE_COLLECTION_GONE_MESSAGE =
  "The collection of this intake was deleted, so it can't be reopened. Start a new intake instead.";
export const INTAKE_TARGET_HAS_NO_GAME_MESSAGE = "Choose a collection for one game.";
export const INTAKE_COLLECTION_IS_SCANNING_MESSAGE =
  "Stop scanning into this intake before changing its collection.";
