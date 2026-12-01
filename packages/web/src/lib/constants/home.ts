import { WIDGET_SUMMARY_CARDS_OF_THE_DAY } from "@magic-vault/shared";

export const HOME_CARD_RAIL_TILE_CLASS = "w-28 shrink-0 snap-start md:w-32";
export const HOME_CARD_OF_THE_DAY_TILE_CLASS = "w-36 shrink-0 snap-start md:w-40";
export const HOME_CARD_RAIL_LOADING_TILE_COUNT = WIDGET_SUMMARY_CARDS_OF_THE_DAY;
export const WIDGET_SUMMARY_INCLUDE_COLLECTION_SUMMARIES_PARAM = "includeCollectionSummaries";
export const ORG_OVERVIEW_QUERY_KEY = "org-overview";
export const WIDGET_SUMMARY_QUERY_KEY = "widget-summary";
export const SCAN_CALENDAR_LEVEL_CLASSES = [
  "bg-foreground/6",
  "bg-primary/25 dark:bg-sidebar-primary/30",
  "bg-primary/50 dark:bg-sidebar-primary/55",
  "bg-primary/75 dark:bg-sidebar-primary/80",
  "bg-primary dark:bg-sidebar-primary",
] as const;
export const SCAN_CALENDAR_KEY_MOVES: Record<string, { weeks: number; days: number }> = {
  ArrowLeft: { weeks: -1, days: 0 },
  ArrowRight: { weeks: 1, days: 0 },
  ArrowUp: { weeks: 0, days: -1 },
  ArrowDown: { weeks: 0, days: 1 },
};
