import {
  ACCOUNT_PATH,
  HOME_PATH,
  LIBRARY_PATH,
  MOBILE_ACCOUNT_PATH,
} from "@/lib/constants/nav";
import {
  ORDERS_PATH,
  RESERVATIONS_PATH,
  SALES_PATH,
} from "@/lib/constants/business";
import { WHATS_NEW_PATH } from "@/lib/constants/feature-highlights";
import { LOOKING_FOR_PATH } from "@/lib/constants/looking-for-list";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { STATS_PATH } from "@/lib/constants/stats";
import { TRADES_PATH } from "@/lib/constants/trade-offers";

export const PATHS_WITHOUT_SCANNER_STATE: ReadonlySet<string> = new Set([
  HOME_PATH,
  LIBRARY_PATH,
  MOBILE_ACCOUNT_PATH,
  STATS_PATH,
  WHATS_NEW_PATH,
  LOOKING_FOR_PATH,
  TRADES_PATH,
  ORDERS_PATH,
  RESERVATIONS_PATH,
  SALES_PATH,
  "/app/health",
]);
export const PATH_PREFIXES_WITHOUT_SCANNER_STATE = [
  `${ACCOUNT_PATH}/`,
  `${SETTINGS_PATHS.root}/`,
] as const;
export const SETTINGS_PATHS_WITH_SCANNER_STATE: ReadonlySet<string> = new Set([
  SETTINGS_PATHS.sounds,
  SETTINGS_PATHS.notifications,
]);
