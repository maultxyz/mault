export const COLLECTIONS_GRID_CLASS =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-1.5 lg:grid-cols-3 2xl:grid-cols-4";

export const COLLECTION_TILE_CLASS =
  "group group/tile relative isolate flex flex-col overflow-hidden rounded-card border border-border bg-card transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:ring-2 hover:ring-primary/20 motion-reduce:transition-none";

export const COLLECTION_TILE_ACTIVE_CLASS =
  "border-primary/60 ring-2 ring-primary/30";

export const COLLECTION_TILE_LIVE_CLASS =
  "border-warning-border ring-2 ring-warning-border/60";

export const COLLECTION_TILE_SELECTED_CLASS =
  "border-primary ring-2 ring-primary";

export const COLLECTION_SELECTION_ISLAND_CLASS =
  "fixed inset-x-3 bottom-[calc(var(--mobile-nav-space,0px)+1.5rem)] z-50 flex flex-col items-stretch gap-1.5 rounded-lg bg-foreground p-1.5 text-xs text-background shadow-popover ring-1 ring-border animate-in fade-in-0 slide-in-from-bottom-4 duration-150 motion-reduce:animate-none md:inset-x-0 md:mx-auto md:w-fit md:flex-row md:items-center md:gap-3 md:pl-3";

export const COLLECTION_SELECTION_ISLAND_LABEL_CLASS = "px-1.5 pt-0.5 font-medium md:p-0";

export const COLLECTION_SELECTION_ISLAND_ACTIONS_CLASS = "flex flex-wrap gap-1.5 max-md:*:flex-1";

export const COLLECTION_SELECTION_ISLAND_BUTTON_CLASS =
  "text-background hover:bg-background/15 hover:text-background dark:hover:bg-background/15";

export const COLLECTION_PREVIEW_CARD_CLASS =
  "absolute top-1/2 left-1/2 aspect-[2.5/3.5] w-20 rounded-md object-cover shadow-lg ring-1 ring-border transition-[translate,rotate] duration-300 ease-out motion-reduce:transition-none";

export const COLLECTION_PREVIEW_FAN_CLASSES = [
  "z-30 -translate-x-1/2 -translate-y-1/2 group-hover:-translate-y-[58%]",
  "z-20 -translate-x-[115%] -translate-y-[44%] -rotate-12 group-hover:-translate-x-[135%] group-hover:-rotate-[18deg]",
  "z-10 translate-x-[15%] -translate-y-[44%] rotate-12 group-hover:translate-x-[35%] group-hover:rotate-[18deg]",
] as const;

export const COLLECTIONS_SKELETON_COUNT = 3;

export const EMPTY_COLLECTION_DELETE = "__delete__";

export const MOBILE_HOME_SEARCH_MIN_COLLECTIONS = 6;

export const COLLECTIONS_PATH = "/app/collections";

export function collectionViewPath(guid: string): string {
  return `${COLLECTIONS_PATH}/${guid}`;
}

export const PHONE_CAMERA_ROUTE_PATH = `${COLLECTIONS_PATH}/:collectionGuid/camera`;

export function phoneCameraPath(guid: string): string {
  return `${collectionViewPath(guid)}/camera`;
}

export const CARD_QUERY_KINDS_REFRESHED_SEPARATELY = ["summary", "export"];
export const CARD_QUERY_KINDS_KEPT_BY_SCAN_SAVE_RECONCILE = [
  "export",
  "bin-counts",
];
export const MOBILE_QUICK_FILTER_PICKER_MIN_OPTIONS = 2;
export const MOBILE_FINISH_FILTER_CHIPS = ["foil", "nonfoil"] as const;

export const ALL_GAMES_COLLECTION_OPTION_VALUE = "all-games";
