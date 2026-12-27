import type { Game } from "./games.interface";
import type { OrderSortList } from "./order-sort.interface";
import type { PickList } from "./pick-list.interface";
import type { PRESET_PASS_SOURCES } from "../constants/sort-bins.constant";

export type ConditionField = string;

export type FieldRenames = Record<ConditionField, ConditionField>;

export type ConditionOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "not_contains"
  | "starts_with"
  | "ends_with"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "in"
  | "not_in"
  | "contains_any"
  | "contains_all"
  | "contains_none"
  | "count_equals"
  | "count_gt"
  | "count_lt"
  | "is_null"
  | "is_not_null";

export interface BinCondition {
  id: string;
  field: ConditionField;
  operator: ConditionOperator;
  value: string | number | string[];
}

export interface BinRuleGroup {
  id: string;
  combinator: "and" | "or";
  conditions: (BinCondition | BinRuleGroup)[];
}

export type FieldType = "string" | "numeric" | "enum" | "set" | "boolean" | "date";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldMeta {
  field: ConditionField;
  label: string;
  type: FieldType;
  path: string;
  operators: { value: ConditionOperator; label: string }[];
  options?: FieldOption[];
  missingCountsAsZero?: boolean;
  unavailableReason?: string;
  isDeprecated?: boolean;
  ruleFieldGroup?: RuleFieldGroup;
}

export interface RuleFieldGroup {
  key: string;
  label: string;
  optionLabel: string;
}

export function isRuleGroup(
  item: BinCondition | BinRuleGroup,
): item is BinRuleGroup {
  return "combinator" in item && "conditions" in item;
}

export interface BinConfig {
  guid: string;
  binNumber: number;
  rules: BinRuleGroup;
  isCatchAll?: boolean;
  isOverride?: boolean;
  overridePriority?: number | null;
  lowMatchPercent?: number | null;
  maxCopies?: number | null;
  maxCopiesBy?: string | null;
  maxCards?: number | null;
  overflowBin?: number | null;
  isDisabled?: boolean;
  pickList?: PickList | null;
  repackPriority?: number | null;
  lastEmptiedAt?: number | null;
  claimedStorageLocation?: ClaimedStorageLocation | null;
  emptyIntoCollectionGuid?: string | null;
}

export type StoragePlanBinAssignments = Record<string, number[]>;

export interface ClaimedStorageLocation {
  guid: string;
  name: string;
  capacity: number | null;
  remainingSlots: number | null;
  batchSize?: number | null;
  usedSlots?: number;
}

export type BinSizePreset =
  | "small"
  | "medium"
  | "large"
  | "xlarge"
  | "xxlarge"
  | "unlimited";

export type BinSizeOption = BinSizePreset | "custom";

export interface BinHeightPreset {
  key: BinSizePreset;
  height: number;
}

export interface RepackSlot {
  id: string;
  rule: BinRuleGroup;
  targetCount: number;
}

export interface RepackConfigPatch {
  isRepackMode: boolean;
  repackSlots: RepackSlot[];
  repackUniqueBy: string | null;
  repackSiftRules: BinRuleGroup | null;
  repackMultiplePacks?: boolean;
  repackAllowedDuplicates?: number;
}

export type BinSetMode =
  | "rules"
  | "repack"
  | "auto-assign"
  | "game-sort"
  | "alphabet"
  | "order-sort"
  | "chaos"
  | "scan-only";

export interface PresetWorkflowStep {
  guid: string;
  position: number;
  presetGuid: string;
  isResortMode: boolean;
}

export interface PresetWorkflowStageInput {
  stepGuid: string | null;
  presetGuid: string;
  isResortMode: boolean;
}

export interface PresetWorkflow {
  guid: string;
  name: string;
  gameGuid: string | null;
  isActive: boolean;
  activeStepGuid: string | null;
  steps: PresetWorkflowStep[];
}

export type PresetPassSource = (typeof PRESET_PASS_SOURCES)[number];

export interface PresetPassInput {
  presetGuid: string;
  source: PresetPassSource;
  name: string;
  existingPresetGuid?: string;
}

export interface PresetWorkflowsAndPresets {
  workflows: PresetWorkflow[];
  presets: BinSet[];
}

export type BinSetGame = Pick<Game, "guid" | "key" | "name">;

export interface BinSet {
  guid: string;
  name: string;
  description: string;
  isActive: boolean;
  bins: BinConfig[];
  game: BinSetGame | null;
  autoAssignField: string | null;
  scanOnly: boolean;
  scanOnlyBin: number | null;
  isRepackMode: boolean;
  repackSlots: RepackSlot[];
  repackUniqueBy: string | null;
  repackSiftRules: BinRuleGroup | null;
  repackMultiplePacks: boolean;
  repackAllowedDuplicates: number;
  isAlphabetMode: boolean;
  alphabetPass: number;
  alphabetPrefix: string;
  alphabetIgnoredWords: string[];
  isChaosMode: boolean;
  chaosBinSize: number | null;
  isOrderSortMode?: boolean;
  orderSort?: OrderSortList | null;
  orderSortConditions?: string[];
  orderSortPath?: number[];
  orderSortStepStartedAt?: number | null;
  skipSaving: boolean;
  isResortMode: boolean;
  matchGameKeys: string[];
  fillStorageLocationGuids: string[];
  fillStorageLocationBins?: StoragePlanBinAssignments;
  createdAt: Date;
  updatedAt: Date;
}

export interface AlphabetStep {
  pass: number;
  prefix: string;
}

export interface AlphabetLetterRange {
  firstLetterIndex: number;
  lastLetterIndex: number;
}

export interface AlphabetPassPlan {
  range: AlphabetLetterRange;
  groups: AlphabetLetterRange[];
}

export interface AlphabetPassGroup {
  binNumber: number;
  label: string;
  isSingleLetter: boolean;
}

export interface AlphabetPass {
  from: string;
  to: string;
  sortsOneLetterPerBin: boolean;
  groups: AlphabetPassGroup[];
}

export type DefaultBinInit = {
  binNumber: number;
  rules: BinRuleGroup;
  isCatchAll: boolean;
  isOverride?: boolean;
  overridePriority?: number | null;
  lowMatchPercent?: number | null;
  maxCopies?: number | null;
  maxCopiesBy?: string | null;
  maxCards?: number | null;
  overflowBin?: number | null;
  isDisabled?: boolean;
  pickList?: PickList | null;
};

export interface ScanOnlyConfig {
  enabled: boolean;
  matchedBin?: number | null;
  unmatchedBin?: number;
}

export interface EmptyAllBinLocation {
  binNumber: number;
  locationGuid: string;
}

export interface EmptyAllBinsOptions {
  collectionGuid?: string;
  locations?: EmptyAllBinLocation[];
  resetAutoAssignedRules?: boolean;
  storeInClaimedLocations?: boolean;
}

export interface EmptyAllBinsInput extends EmptyAllBinsOptions {
  binNumbers: number[];
}

export type CopiesInBin = (bin: BinConfig, copiesBy: string) => number;
