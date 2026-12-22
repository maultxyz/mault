export const COLLECTION_HEADER_VALUE_SPARKLINE = { width: 96, height: 28, verticalPadding: 3, strokeWidth: 1.5 } as const;
export const LIBRARY_CHANGE_SPARKLINE = { width: 56, height: 22, strokeWidth: 1.5, baselineDash: "1 3" } as const;
export const LIBRARY_COLLECTION_SKELETON_ROWS = 4;
export const LIBRARY_COLLECTION_SORTS = ["recent", "name", "value", "cards"] as const;
export const LIBRARY_COLLECTION_SORT_STORAGE_KEY = "mault:library-collection-sort";
export const LIBRARY_PREVIEW_FAN_MAX_CARDS = 3;
export const LIBRARY_PREVIEW_FAN_CARD_CLASS =
  "absolute top-0 left-1/2 aspect-[2.5/3.5] w-6.5 overflow-hidden rounded-sm bg-muted ring-1 ring-border";
export const LIBRARY_PREVIEW_FAN_POSITION_CLASSES: Record<number, readonly string[]> = {
  1: ["z-30 -translate-x-1/2"],
  2: ["z-30 -translate-x-[calc(50%+4px)] -rotate-4", "z-20 -translate-x-[calc(50%-4px)] rotate-4"],
  3: [
    "z-30 -translate-x-[calc(50%+7px)] -rotate-7",
    "z-20 -translate-x-1/2",
    "z-10 -translate-x-[calc(50%-7px)] rotate-7",
  ],
};
