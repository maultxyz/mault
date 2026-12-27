import { MEASURE_TINT_CLASS } from "@/lib/constants/ui";
import type { HomeHighlightTone } from "@/lib/interfaces/home";
import { WIDGET_SUMMARY_CARDS_OF_THE_DAY } from "@magic-vault/shared";

export const HOME_CARD_RAIL_TILE_CLASS = "w-28 shrink-0 snap-start md:w-32";
export const HOME_CARD_OF_THE_DAY_TILE_CLASS = "w-36 shrink-0 snap-start md:w-40";
export const HOME_COLLECTION_RAIL_COUNT = 6;
export const HOME_COLLECTION_RAIL_PREVIEW_COUNT = 4;
export const MOBILE_HOME_QUICK_ACTION_CLASS =
  "flex min-w-0 flex-col items-center gap-1.5 text-center text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
export const MOBILE_HOME_QUICK_ACTION_ICON_CLASS =
  "grid size-13 place-items-center rounded-full";
export const HOME_CARD_RAIL_LOADING_TILE_COUNT = WIDGET_SUMMARY_CARDS_OF_THE_DAY;
export const WIDGET_SUMMARY_INCLUDE_COLLECTION_SUMMARIES_PARAM = "includeCollectionSummaries";
export const ORG_OVERVIEW_QUERY_KEY = "org-overview";
export const WIDGET_SUMMARY_QUERY_KEY = "widget-summary";
export const HOME_HIGHLIGHT_ROW_TONE_CLASS: Record<HomeHighlightTone, string> = {
  attention: MEASURE_TINT_CLASS.attention,
  success: "bg-success-muted/60",
  cards: MEASURE_TINT_CLASS.cards,
};
export const SCAN_CALENDAR_LEVEL_CLASSES = [
  "bg-foreground/6",
  "bg-measure-activity/25 dark:bg-measure-activity/30",
  "bg-measure-activity/50 dark:bg-measure-activity/55",
  "bg-measure-activity/75 dark:bg-measure-activity/80",
  "bg-measure-activity",
] as const;
export const SCAN_CALENDAR_KEY_MOVES: Record<string, { weeks: number; days: number }> = {
  ArrowLeft: { weeks: -1, days: 0 },
  ArrowRight: { weeks: 1, days: 0 },
  ArrowUp: { weeks: 0, days: -1 },
  ArrowDown: { weeks: 0, days: 1 },
};
