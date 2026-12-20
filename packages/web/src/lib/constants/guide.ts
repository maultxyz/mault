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

export const GUIDE_PAGE_GUTTER_CLASS = "px-4 md:px-8 xl:px-12";

export const GUIDE_SECTION_CLASS = `scroll-mt-14 py-8 md:py-12 ${GUIDE_PAGE_GUTTER_CLASS}`;

export const GUIDE_SELECTION_BADGE_CLASS =
  "h-6 rounded-md border-border bg-foreground/10 px-2 text-sm font-medium tracking-normal text-foreground normal-case";

export const GUIDE_CURRENT_STEP_CLASS =
  "-mx-2.5 rounded-lg bg-primary/5 px-2.5 ring-1 ring-primary/20 dark:bg-primary/10";

export const GUIDE_CURRENT_LIST_STEP_CLASS = "bg-primary/5 dark:bg-primary/10";
