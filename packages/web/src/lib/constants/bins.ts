import type { BinsPageView } from "@/lib/interfaces/bins";
import type {
  CreatePresetFormValues,
} from "@/schemas/sort-bins.schema";
import {
} from "@magic-vault/shared";
import type {
  AddPassFormValues,
  BinSetMode,
  FeatureFlagKey,
  StoragePlanLocationStatus,
} from "@magic-vault/shared";

export const SORTING_RULES_PATH = "/app/rules";
export const SORTING_RULES_PRESET_PARAM = "preset";
export const sortingRulesPresetPath = (presetGuid: string) =>
  `${SORTING_RULES_PATH}?${SORTING_RULES_PRESET_PARAM}=${encodeURIComponent(presetGuid)}`;
export const PRESET_WORKFLOW_PATH = "/app/rules/multi-stage/:workflowGuid";
export const presetWorkflowPath = (workflowGuid: string) =>
  `/app/rules/multi-stage/${workflowGuid}`;
export const PRESET_KINDS = ["rules", "multiStage"] as const;
export const BIN_RULE_TRANSFER_MODES = ["copy", "move"] as const;
export const CREATE_PRESET_DEFAULT_VALUES: CreatePresetFormValues = {
  name: "",
  kind: "rules",
  firstPresetGuid: "",
};
export const RULE_PREVIEW_HOVER_DELAY_MS = 200;
export const SORTING_PASSES_FLAG = "sortingPasses";
export const ADD_PASS_DEFAULT_VALUES: AddPassFormValues = {
  source: "empty",
  existingPresetGuid: null,
};

export const CONDITION_INPUT_CLASS = "max-md:h-10";

export const CONDITION_FIELD_CLASS = "max-md:basis-full";

export const CONDITION_SELECT_TRIGGER_CLASS =
  "max-md:data-[size=default]:h-10 max-md:px-3 max-md:font-normal";

export const DEFAULT_MAX_COPIES = 4;

export const DEFAULT_CATCH_ALL_MATCH_PERCENT = 80;

export const REPACK_ALLOW_DUPLICATES_VALUE = "$allow";

export const NO_OVERFLOW_VALUE = "$none";
export const NO_EMPTY_INTO_COLLECTION_VALUE = "$none";
export const BIN_EMPTY_INTO_COLLECTION_FLAG = "binEmptyIntoCollection";
export const REPACK_PRIORITY_AUTO_VALUE = "$auto";

export const PICK_LIST_DECKLIST_MAX_LENGTH = 50000;

export const BIN_SETTINGS_LIST_CLASS =
  "flex flex-col divide-y rounded-lg border";

export const MOBILE_BINS_SCREEN_PARAM = "screen";
export const MOBILE_BINS_BIN_PARAM = "bin";

export const SORTING_MODE_OPTIONS: BinSetMode[] = [
  "rules",
  "scan-only",
  "auto-assign",
  "game-sort",
  "repack",
  "alphabet",
  "order-sort",
  "chaos",
];

export const SORTING_MODE_LABEL_KEYS: Record<BinSetMode, string> = {
  rules: "sortingModePanel.rules.heading",
  "scan-only": "scanOnlyPanel.heading",
  "auto-assign": "autoAssignPanel.heading",
  "game-sort": "gameSortPanel.heading",
  repack: "repackPanel.heading",
  alphabet: "alphabetPanel.heading",
  "order-sort": "orderSortPanel.heading",
  chaos: "chaosPanel.heading",
};

export const SORTING_MODE_DESCRIPTION_KEYS: Record<BinSetMode, string> = {
  rules: "sortingModePanel.rules.description",
  "scan-only": "scanOnlyPanel.description",
  "auto-assign": "autoAssignPanel.description",
  "game-sort": "gameSortPanel.description",
  repack: "repackPanel.description",
  alphabet: "alphabetPanel.description",
  "order-sort": "orderSortPanel.description",
  chaos: "chaosPanel.description",
};

export const SORTING_MODE_SUMMARY_KEYS: Record<BinSetMode, string> = {
  rules: "sortingModePanel.summaries.rules",
  "scan-only": "sortingModePanel.summaries.scan-only",
  "auto-assign": "sortingModePanel.summaries.auto-assign",
  "game-sort": "sortingModePanel.summaries.game-sort",
  repack: "sortingModePanel.summaries.repack",
  alphabet: "sortingModePanel.summaries.alphabet",
  "order-sort": "sortingModePanel.summaries.order-sort",
  chaos: "sortingModePanel.summaries.chaos",
};

export const SORTING_MODE_SELECT_ID = "sorting-mode";
export const ORDER_SORT_FLAG = "orderSort";
export const ORDER_SORT_HEADING_ID = "order-sort-heading";
export const ORDER_SORT_FILE_ACCEPT = ".csv,text/csv";
export const BINS_VIEW_PARAM = "view";
export const sortingRulesPresetStoragePath = (presetGuid: string) =>
  `${sortingRulesPresetPath(presetGuid)}&${BINS_VIEW_PARAM}=storage`;
export const BINS_PAGE_VIEWS = ["rules", "storage"] as const satisfies readonly BinsPageView[];
export const ADD_STORAGE_LOCATIONS_SEARCH_ID = "add-storage-locations-search";
export const STORAGE_PLAN_STATUS_BADGE_VARIANT: Record<
  StoragePlanLocationStatus,
  "info" | "secondary" | "outline"
> = {
  filling: "info",
  full: "secondary",
  waiting: "outline",
};
export const SORTING_MODE_DESCRIPTION_ID = "sorting-mode-description";
export const SORTING_MODE_SUMMARY_ID = "sorting-mode-summary";
export const AUTO_ASSIGN_FIELD_SELECT_ID = "auto-assign-field";
export const RESET_AUTO_ASSIGN_HINT_ID = "reset-auto-assign-hint";
export const ALPHABET_IGNORED_WORDS_INPUT_ID = "alphabet-ignored-words";
export const ALPHABET_IGNORED_WORDS_DESCRIPTION_ID = "alphabet-ignored-words-description";

export const SORTING_RULES_BUILDER_FLAG: FeatureFlagKey = "sortingRulesBuilder";
export const COLLECTION_COPY_RULES_FLAG: FeatureFlagKey = "collectionCopyRules";
export const BIN_COPY_RULES_FLAG: FeatureFlagKey = "binCopyRules";
export const COLLECTOR_NUMBER_RULES_FLAG: FeatureFlagKey = "collectorNumberRules";
export const CARD_KINGDOM_BUYLIST_RULES_FLAG: FeatureFlagKey = "cardKingdomBuylistRules";
export const PRICE_SOURCE_RULE_FIELDS_FLAG: FeatureFlagKey = "priceSourceRuleFields";
export const MANAPOOL_PRICES_FLAG: FeatureFlagKey = "manapoolPrices";
export const NO_BINS_EMPTIED_LOCALLY: ReadonlyMap<number, number> = new Map();
export const CARD_LANGUAGE_RULES_FLAG: FeatureFlagKey = "cardLanguageRules";
export const DEPRECATED_RULE_FIELDS_FLAG: FeatureFlagKey = "deprecatedRuleFields";
export const UNAVAILABLE_RULE_FIELD_ITEM_CLASS = "data-disabled:opacity-100";
export const RULE_GROUP_MAX_NESTING = 2;

export const GAME_SORT_UNUSED_BIN_VALUE = "unused";

export const GAME_SORT_BINS_FORM_ID = "game-sort-bins-form";

export const ANY_BIN_VALUE = "any";

export const ADD_STORAGE_LOCATIONS_BIN_ID = "add-storage-locations-bin";

export const PASS_SAVING_CHOICES = ["update", "copy"] as const;
