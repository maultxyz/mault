import { WIDGET_SUMMARY_CARDS_OF_THE_DAY } from "@magic-vault/shared";
export const HOME_HERO_SPARKLINE = {
  height: 56,
  top: 4,
  lineHeight: 44,
  strokeWidth: 2,
  fillOpacity: 0.16,
} as const;
export const HOME_CARD_RAIL_TILE_WIDTH = 112;
export const HOME_CARD_OF_THE_DAY_TILE_WIDTH = 148;
export const HOME_CARD_RAIL_LOADING_TILE_COUNT = WIDGET_SUMMARY_CARDS_OF_THE_DAY;
export const HOME_CARD_RAIL_SKELETON_LINE_HEIGHT = 12;
export const HOME_SKELETON_HEIGHTS = { hero: 190, activityChart: 120 } as const;
export const HOME_TOP_CARDS_LIST_COUNT = 5;
export const SCAN_CALENDAR_MIN_CELL_SIZE = 12;
export const SCAN_CALENDAR_CELL_GAP = 2;
export const SCAN_CALENDAR_CELL_RADIUS = 3;
export const SCAN_CALENDAR_WEEKDAY_LABEL_WIDTH = 28;
export const SCAN_CALENDAR_MONTH_LABEL_HEIGHT = 16;
export const SCAN_CALENDAR_LEVEL_OPACITIES = [1, 0.3, 0.55, 0.8, 1] as const;
export const HOME_COLLECTION_RAIL_TILE_WIDTH = 176;
export const HOME_COLLECTION_RAIL_PREVIEW_WIDTH = 40;
export const HOME_COLLECTION_RAIL_PREVIEW_OVERLAP = 14;
export const HOME_COLLECTION_RAIL_PREVIEW_COUNT = 4;
export const HOME_COLLECTION_RAIL_COUNT = 6;
