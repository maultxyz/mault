import type { ReactNode } from "react";

export type HotkeyGroup =
  | "general"
  | "navigation"
  | "scanner"
  | "cardDetail"
  | "intake"
  | "trades"
  | "matchValidation"
  | "pickWalk";

export type HotkeyId =
  | "showShortcuts"
  | "toggleSidebar"
  | "focusSearch"
  | "openGlobalSearch"
  | "quickAddCards"
  | "dismissToasts"
  | "selectAll"
  | "clearSelection"
  | "deleteSelection"
  | "save"
  | "goScanner"
  | "goCollections"
  | "goSortingRules"
  | "goStorage"
  | "goCalibrate"
  | "goSettings"
  | "goAdmin"
  | "goNextSorterNeedingAttention"
  | "goSorter1"
  | "goSorter2"
  | "goSorter3"
  | "scanPauseResume"
  | "scanEmergencyStop"
  | "scanNow"
  | "scanFeed"
  | "scanFlatbedCard"
  | "scanToggleAutoFeed"
  | "scanCycleFoil"
  | "scanPickSet"
  | "scanMarkNM"
  | "scanMarkLP"
  | "scanMarkMP"
  | "scanMarkHP"
  | "scanMarkDMG"
  | "scanMarkGrade6"
  | "scanMarkGrade7"
  | "scanMarkFinish"
  | "scanClearDevice"
  | "scanStopSession"
  | "pickMissing"
  | "cardPrevious"
  | "cardNext"
  | "cardCorrect"
  | "cardMarkCorrect"
  | "cardToggleFoil"
  | "cardConditionNM"
  | "cardConditionLP"
  | "cardConditionMP"
  | "cardConditionHP"
  | "cardConditionDMG"
  | "cardClose"
  | "cardRemove"
  | "reviewStart"
  | "reviewAccept"
  | "reviewPreviousMatch"
  | "reviewNextMatch"
  | "reviewCycleFoil"
  | "reviewCycleCondition"
  | "reviewCycleLanguage"
  | "intakeOpenScanner"
  | "tradeAccept"
  | "tradeDecline"
  | "matchValidationCorrect"
  | "matchValidationIncorrect"
  | "matchValidationBadScan"
  | "matchValidationSkip"
  | "matchValidationBack"
  | "pickNext"
  | "pickPrevious"
  | "pickToggle";

export interface HotkeyCombo {
  key: string;
  shift?: boolean;
  mod?: boolean;
}

export interface HotkeyDefinition {
  group: HotkeyGroup;
  keys: HotkeyCombo[];
  alternativeKeys?: HotkeyCombo[];
  ignoredInTextFields?: boolean;
}

export type HotkeyHandlers = Partial<Record<HotkeyId, () => void>>;

export interface HotkeyRegistration {
  getHandlers: () => HotkeyHandlers;
  isEnabled: () => boolean;
  priority: number;
}

export interface HotkeyHintProps {
  id: HotkeyId;
  className?: string;
  showWhenInactive?: boolean;
}

export interface KbdProps {
  children: ReactNode;
  className?: string;
}
