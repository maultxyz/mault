import { SET_COMPLETION_GOALS, type FeatureFlagKey, type SetCompletionGoal } from "@magic-vault/shared";

export const SET_COMPLETION_FLAG: FeatureFlagKey = "setCompletion";
export const SET_COMPLETION_PATH = "/app/sets";
export const SET_COMPLETION_COLLECTION_PARAM = "collection";
export const SET_COMPLETION_SET_PARAM = "set";
export const SET_COMPLETION_SEARCH_PARAM = "q";
export const SET_COMPLETION_STATUS_PARAM = "status";
export const SET_COMPLETION_OWNERSHIP_PARAM = "cards";
export const SET_COMPLETION_GOAL_PARAM = "goal";
export const SET_COMPLETION_SORT_PARAM = "sort";
export const SET_COMPLETION_PAGE_PARAM = "page";
export const SET_COMPLETION_OPEN_CARD_PARAM = "card";
export const SET_COMPLETION_QUERY_KEY = "set-completion";
export const SET_COMPLETION_SKELETON_ROWS = 9;

export const SET_COMPLETION_SCROLL_CLASS = "min-h-0 flex-1 overflow-y-auto scroll-pt-28 md:scroll-pt-14";

export const SET_COMPLETION_TOOLBAR_CLASS =
  "sticky top-0 z-10 -mx-4 -mt-4 flex flex-col gap-2 border-b bg-background px-4 py-2 md:-mx-3 md:-mt-2 md:flex-row md:items-center md:gap-1.5 md:px-3";

export const SET_CARDS_TOOLBAR_CLASS =
  "sticky top-0 z-10 flex min-w-0 items-center gap-1.5 border-b bg-background p-2";

export const SET_CARDS_SCROLL_CLASS = "[container-type:size]";

export const SET_COMPLETION_MISSING_CARD_CLASS = "opacity-35 grayscale";

export const SET_STATS_DETAILS_ID = "set-completion-details";
export const SET_STATS_DETAILS_OPEN_STORAGE_KEY = "mault:set-stats-details-open";

export const SET_STATS_FIGURE_CLASS = "flex min-w-0 flex-col text-left md:flex-row md:gap-1";

export const SET_STATS_FIGURE_BUTTON_CLASS =
  "-mx-1.5 rounded-lg px-1.5 outline-none transition-colors hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11 md:py-1 motion-reduce:transition-none";

export const SET_STATS_ROW_CLASS =
  "-mx-1.5 flex w-[calc(100%+0.75rem)] rounded-lg px-1.5 py-1.5 text-left outline-none transition-colors hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";

export const SET_COMPLETION_NOT_STARTED_PREVIEW_CLASS =
  "opacity-50 grayscale transition-[opacity,filter] duration-300 group-hover:opacity-100 group-hover:grayscale-0 motion-reduce:transition-none";

export function setCompletionPath(
  scope: string,
  setCode?: string,
  goal: SetCompletionGoal = SET_COMPLETION_GOALS[0],
): string {
  return `${SET_COMPLETION_PATH}?${new URLSearchParams({
    [SET_COMPLETION_COLLECTION_PARAM]: scope,
    ...(setCode ? { [SET_COMPLETION_SET_PARAM]: setCode } : {}),
    ...(goal === SET_COMPLETION_GOALS[0] ? {} : { [SET_COMPLETION_GOAL_PARAM]: goal }),
  })}`;
}
