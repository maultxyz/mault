export const EMPTY_CHECKLIST: Record<string, boolean> = {};

export const GUIDE_ANCHOR_SCROLL_MAX_FRAMES = 120;

export const GUIDE_ANCHOR_HIGHLIGHT_MS = 2500;

export const GUIDE_ANCHOR_HIGHLIGHT_CLASSES = [
  "ring-2",
  "ring-primary",
  "ring-offset-4",
  "ring-offset-background",
  "rounded-md",
];

export const GUIDE_PINNED_SELECTIONS_TOP_OFFSET_PX = 56;

export const GUIDE_ACTIVE_SECTION_OFFSET_PX = 120;

export const GUIDE_PAGE_GUTTER_CLASS = "px-4 md:px-8";

export const GUIDE_SECTION_CLASS = `scroll-mt-14 py-10 md:py-14 ${GUIDE_PAGE_GUTTER_CLASS}`;

export const GUIDE_SECTION_TITLE_CLASS =
  "font-heading text-2xl font-semibold tracking-tight text-balance md:text-3xl";

export const GUIDE_SECTION_DESCRIPTION_CLASS =
  "max-w-xl text-base/relaxed text-pretty text-foreground/75";

export const GUIDE_SELECTION_BADGE_CLASS =
  "h-6 rounded-md border-border bg-foreground/10 px-2 text-sm font-medium tracking-normal text-foreground normal-case";

export const GUIDE_CURRENT_STEP_CLASS =
  "-mx-2.5 rounded-lg bg-primary/5 px-2.5 ring-1 ring-primary/20 dark:bg-primary/10";

export const GUIDE_PRINT_PAGE_MARGIN = "14mm 12mm 16mm";

export const GUIDE_PRINT_FOOTER_STYLE =
  "font-family: \"Figtree Variable\", sans-serif; font-size: 8.5pt; color: #4b5563;";

export const GUIDE_PRINT_PAGE_NUMBER_TOKEN = "__PRINT_PAGE__";

export const GUIDE_PRINT_PAGE_TOTAL_TOKEN = "__PRINT_PAGES__";

export const GUIDE_PRINT_IMAGE_WAIT_MS = 4000;

export const GUIDE_CURRENT_LIST_STEP_CLASS = "bg-primary/5 dark:bg-primary/10";
