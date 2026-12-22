import type { CardGridDensity, CardScanTimeline } from "@/lib/interfaces/cards";

export const CARD_GRID_DENSITIES: CardGridDensity[] = [
  "compact",
  "comfortable",
  "large",
];

export const CARD_GRID_DENSITY_CLASS: Record<CardGridDensity, string> = {
  compact:
    "grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] @3xl:grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-1.5",
  comfortable:
    "grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] @3xl:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2",
  large:
    "grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] @3xl:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3",
};

export const CARD_GRID_CLASS = CARD_GRID_DENSITY_CLASS.comfortable;

export const CARD_SCAN_TIMELINE_OPTIONS: CardScanTimeline[] = [
  "off",
  "day",
  "hour",
];

export const CARD_SCAN_TIMELINE_LOAD_AHEAD_MARGIN = "800px";
export const CARD_SCAN_TIMELINE_BLOCK_CONTENT_CLASS =
  "-m-1 p-1 [content-visibility:auto] [contain-intrinsic-size:auto_600px]";

export const REVIEW_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3";


export const NEW_CARD_ANIMATION_WINDOW_MS = 5_000;

export const PENDING_SCAN_CARD_SAVED_RETENTION_MS = 30_000;

export const REVIEW_GRID_NO_SELECTION_VALUE = "none";

export const SELECTION_ACTION_BAR_BUTTON_CLASS =
  "text-background hover:bg-background/15 hover:text-background dark:hover:bg-background/15";

export const SELECTION_ACTION_BAR_DESTRUCTIVE_BUTTON_CLASS =
  "bg-destructive text-white hover:bg-destructive/90 dark:bg-destructive dark:hover:bg-destructive/90";

export const CARD_GRID_SELECTION_GROUP_CLASS = "group/card-grid";

export const CARD_TILE_SELECT_CHECKBOX_VISIBILITY_CLASS =
  "pointer-fine:opacity-0 pointer-fine:group-hover/tile:opacity-100 pointer-fine:focus-within:opacity-100 pointer-fine:group-has-[[data-checked]]/card-grid:opacity-100 transition-opacity motion-reduce:transition-none";

export const NARROW_CAPTION_HIDDEN_CLASS = "@max-[11rem]:hidden";
export const NARROW_CAPTION_ONLY_CLASS = "hidden @max-[11rem]:flex";

export const CARD_TILE_OFFSCREEN_SKIP_CLASS =
  "[content-visibility:auto] [contain-intrinsic-size:auto_20rem]";

export const REVIEW_GRID_TILE_OFFSCREEN_SKIP_CLASS =
  "[content-visibility:auto] [contain-intrinsic-size:auto_28rem]";
