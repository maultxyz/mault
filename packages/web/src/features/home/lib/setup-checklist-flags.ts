import {
  SETUP_CHECKLIST_DISMISSED_KEY,
  SORTING_RULES_VISITED_KEY,
} from "@/lib/constants/storage-keys";
import { createStoredFlag } from "@/lib/stored-flag";

export const useSetupChecklistDismissed = createStoredFlag(SETUP_CHECKLIST_DISMISSED_KEY);
export const useSortingRulesVisited = createStoredFlag(SORTING_RULES_VISITED_KEY);
