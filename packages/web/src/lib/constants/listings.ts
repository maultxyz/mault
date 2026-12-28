import type { TableSkeletonColumn } from "@/lib/interfaces/skeletons";

export const LISTINGS_MARKETPLACES_SECTION_ID = "listings-marketplaces";
export const LISTINGS_COLLECTIONS_SECTION_ID = "listings-collections";
export const LISTINGS_TAKE_DOWN_SECTION_ID = "listings-take-down";

export const LISTINGS_FIGURES_GRID_CLASSES: Record<number, string> = {
  3: "grid-cols-3",
  4: "grid-cols-2 md:grid-cols-4",
  5: "grid-cols-2 max-md:[&>*:last-child]:col-span-2 md:grid-cols-5",
};

export const LISTINGS_SECTION_HEADING_CLASS =
  "scroll-mt-28 rounded-sm font-heading text-base font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:text-sm";

export const LISTINGS_COUNT_LINK_CLASS =
  "inline-flex min-h-6 items-center rounded-sm font-medium text-primary tabular-nums underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export const LISTINGS_COLLECTIONS_PAGE_SIZE = 25;

export const LISTINGS_FIGURES_SKELETON_TILES = 5;
export const LISTINGS_MARKETPLACES_SKELETON_ROWS = 3;
export const LISTINGS_COLLECTIONS_SKELETON_ROWS = 4;

export const LISTINGS_MARKETPLACES_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-32", className: "flex-[2]" },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-24" },
  { barClassName: "w-24" },
];

export const LISTINGS_COLLECTIONS_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-32", className: "flex-[2]" },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-10", alignsEnd: true },
  { barClassName: "w-10", alignsEnd: true },
];

export const LISTED_CARDS_SEARCH_PARAM = "search";
export const LISTED_CARDS_MARKETPLACE_PARAM = "marketplace";
export const LISTED_CARDS_COLLECTION_PARAM = "collection";
export const LISTED_CARDS_SORT_PARAM = "sort";
export const LISTED_CARDS_FILTER_ALL = "all";
export const LISTED_CARDS_SKELETON_ROWS = 12;

export const LISTED_CARDS_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-40", className: "flex-[3]" },
  { barClassName: "w-8" },
  { barClassName: "w-24", className: "flex-[2]" },
  { barClassName: "w-20" },
  { barClassName: "w-24", className: "flex-[2]" },
  { barClassName: "w-12", alignsEnd: true },
  { barClassName: "w-12", alignsEnd: true },
];
