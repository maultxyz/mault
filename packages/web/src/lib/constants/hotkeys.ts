import { MATCH_VALIDATIONS_ENABLED } from "@/lib/constants/match-validations";
import { SORTING_RULES_PATH } from "@/lib/constants/bins";
import type {
  HotkeyDefinition,
  HotkeyGroup,
  HotkeyId,
} from "@/lib/interfaces/hotkeys";
import { STORAGE_PATH } from "@/lib/constants/storage";

export const HOTKEY_SEQUENCE_TIMEOUT_MS = 1000;

export const HOTKEY_APPLE_PLATFORM_PATTERN = /Mac|iPhone|iPad|iPod/;

export const HOTKEY_APPLE_MOD_LABEL = "⌘";

export const HOTKEY_PRIORITY_OVERRIDE = 1;

export const HOTKEY_PRIORITY_FALLBACK = -1;

export const HOTKEY_SEARCH_ATTRIBUTE = "data-hotkey-search";

export const HOTKEY_IGNORED_TARGET_SELECTOR =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="combobox"], [role="listbox"], [role="menu"], [role="slider"]';

export const HOTKEY_CONTROL_SELECTOR =
  'button, a[href], summary, [role="button"], [role="checkbox"], [role="switch"], [role="radio"], [role="tab"]';

export const HOTKEY_CONTROL_ACTIVATION_KEYS: readonly string[] = [" ", "enter"];

export const HOTKEY_BLOCKING_OVERLAY_SELECTOR =
  '[role="dialog"], [role="alertdialog"]';

export const HOTKEY_KEY_LABEL_KEYS: Record<string, string> = {
  " ": "hotkeys.keys.space",
  enter: "hotkeys.keys.enter",
  arrowleft: "hotkeys.keys.left",
  arrowright: "hotkeys.keys.right",
  arrowup: "hotkeys.keys.up",
  arrowdown: "hotkeys.keys.down",
  escape: "hotkeys.keys.escape",
  delete: "hotkeys.keys.delete",
};

export const HOTKEY_GROUP_ORDER: HotkeyGroup[] = [
  "general",
  "navigation",
  "scanner",
  "cardDetail",
  "intake",
  "trades",
  ...(MATCH_VALIDATIONS_ENABLED ? (["matchValidation"] as const) : []),
  "pickWalk",
];

export const HOTKEYS: Record<HotkeyId, HotkeyDefinition> = {
  showShortcuts: { group: "general", keys: [{ key: "?" }] },
  toggleSidebar: { group: "general", keys: [{ key: "[" }] },
  focusSearch: { group: "general", keys: [{ key: "/" }] },
  openGlobalSearch: { group: "general", keys: [{ key: "/", mod: true }] },
  quickAddCards: { group: "general", keys: [{ key: "q" }] },
  dismissToasts: { group: "general", keys: [{ key: "d", shift: true }] },
  clearSelection: { group: "general", keys: [{ key: "escape" }] },
  deleteSelection: { group: "general", keys: [{ key: "delete" }] },
  selectAll: {
    group: "general",
    keys: [{ key: "a", mod: true }],
    ignoredInTextFields: true,
  },
  save: { group: "general", keys: [{ key: "s", mod: true }] },
  goScanner: { group: "navigation", keys: [{ key: "g" }, { key: "s" }] },
  goCollections: { group: "navigation", keys: [{ key: "g" }, { key: "c" }] },
  goSortingRules: {
    group: "navigation",
    keys: [{ key: "g" }, { key: "r" }],
  },
  goStorage: { group: "navigation", keys: [{ key: "g" }, { key: "b" }] },
  goCalibrate: { group: "navigation", keys: [{ key: "g" }, { key: "d" }] },
  goSettings: { group: "navigation", keys: [{ key: "g" }, { key: "," }] },
  goAdmin: { group: "navigation", keys: [{ key: "g" }, { key: "a" }] },
  goNextSorterNeedingAttention: {
    group: "navigation",
    keys: [{ key: "g" }, { key: "n" }],
  },
  goSorter1: { group: "navigation", keys: [{ key: "g" }, { key: "1" }] },
  goSorter2: { group: "navigation", keys: [{ key: "g" }, { key: "2" }] },
  goSorter3: { group: "navigation", keys: [{ key: "g" }, { key: "3" }] },
  scanPauseResume: { group: "scanner", keys: [{ key: " " }] },
  scanEmergencyStop: { group: "scanner", keys: [{ key: "x", shift: true }] },
  scanNow: { group: "scanner", keys: [{ key: "s" }] },
  scanFeed: { group: "scanner", keys: [{ key: "f" }] },
  scanFlatbedCard: { group: "scanner", keys: [{ key: " " }] },
  scanToggleAutoFeed: { group: "scanner", keys: [{ key: "a" }] },
  scanClearDevice: { group: "scanner", keys: [{ key: "c", shift: true }] },
  scanStopSession: { group: "scanner", keys: [{ key: "e", shift: true }] },
  scanCycleFoil: { group: "scanner", keys: [{ key: "f", shift: true }] },
  scanPickSet: { group: "scanner", keys: [{ key: "s", shift: true }] },
  scanMarkNM: { group: "scanner", keys: [{ key: "1" }] },
  scanMarkLP: { group: "scanner", keys: [{ key: "2" }] },
  scanMarkMP: { group: "scanner", keys: [{ key: "3" }] },
  scanMarkHP: { group: "scanner", keys: [{ key: "4" }] },
  scanMarkDMG: { group: "scanner", keys: [{ key: "5" }] },
  scanMarkGrade6: { group: "scanner", keys: [{ key: "6" }] },
  scanMarkGrade7: { group: "scanner", keys: [{ key: "7" }] },
  scanMarkFinish: { group: "scanner", keys: [{ key: "f" }] },
  cardPrevious: { group: "cardDetail", keys: [{ key: "arrowleft" }] },
  cardNext: { group: "cardDetail", keys: [{ key: "arrowright" }] },
  cardCorrect: { group: "cardDetail", keys: [{ key: "c" }] },
  cardMarkCorrect: { group: "cardDetail", keys: [{ key: "arrowup" }] },
  cardToggleFoil: { group: "cardDetail", keys: [{ key: "f" }] },
  cardConditionNM: { group: "cardDetail", keys: [{ key: "1" }] },
  cardConditionLP: { group: "cardDetail", keys: [{ key: "2" }] },
  cardConditionMP: { group: "cardDetail", keys: [{ key: "3" }] },
  cardConditionHP: { group: "cardDetail", keys: [{ key: "4" }] },
  cardConditionDMG: { group: "cardDetail", keys: [{ key: "5" }] },
  cardClose: { group: "cardDetail", keys: [{ key: "escape" }] },
  cardRemove: { group: "cardDetail", keys: [{ key: "delete" }] },
  reviewStart: { group: "cardDetail", keys: [{ key: "r" }] },
  reviewAccept: { group: "cardDetail", keys: [{ key: "enter" }] },
  reviewPreviousMatch: { group: "cardDetail", keys: [{ key: "arrowup" }] },
  reviewNextMatch: { group: "cardDetail", keys: [{ key: "arrowdown" }] },
  reviewCycleFoil: { group: "cardDetail", keys: [{ key: "f" }] },
  reviewCycleCondition: { group: "cardDetail", keys: [{ key: "d" }] },
  reviewCycleLanguage: { group: "cardDetail", keys: [{ key: "l" }] },
  intakeOpenScanner: { group: "intake", keys: [{ key: "o" }] },
  tradeAccept: { group: "trades", keys: [{ key: "a" }] },
  tradeDecline: { group: "trades", keys: [{ key: "d" }] },
  matchValidationCorrect: { group: "matchValidation", keys: [{ key: "a" }] },
  matchValidationIncorrect: { group: "matchValidation", keys: [{ key: "s" }] },
  matchValidationBadScan: { group: "matchValidation", keys: [{ key: "d" }] },
  matchValidationSkip: { group: "matchValidation", keys: [{ key: "f" }] },
  matchValidationBack: {
    group: "matchValidation",
    keys: [{ key: "arrowleft" }],
  },
  pickNext: {
    group: "pickWalk",
    keys: [{ key: "j" }],
    alternativeKeys: [{ key: "arrowdown" }],
  },
  pickPrevious: {
    group: "pickWalk",
    keys: [{ key: "k" }],
    alternativeKeys: [{ key: "arrowup" }],
  },
  pickToggle: { group: "pickWalk", keys: [{ key: " " }] },
  pickMissing: { group: "pickWalk", keys: [{ key: "m" }] },
};

export const SORTER_SWITCH_HOTKEY_IDS = ["goSorter1", "goSorter2", "goSorter3"] as const satisfies readonly HotkeyId[];

export const HOTKEY_ROUTES = {
  goScanner: "/app",
  goCollections: "/app/collections",
  goSortingRules: SORTING_RULES_PATH,
  goStorage: STORAGE_PATH,
  goCalibrate: "/app/calibrate",
  goSettings: "/app/settings",
  goAdmin: "/app/admin",
} as const satisfies Partial<Record<HotkeyId, string>>;
