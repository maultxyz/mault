import type {
  AlphabetStep,
  BinCondition,
  BinConfig,
  BinRuleGroup,
  BinSet,
  Collection,
  EmptyBinOptions,
  PickListInput,
  FieldMeta,
  OrderSortConfig,
  OrderSortPass,
  PresetWorkflow,
  PresetWorkflowStep,
  PlayingCard,
  PickList,
  SortTestGroupCheck,
  RepackSlot,
  RuleWarning,
  StoragePlanBinAssignments,
} from "@magic-vault/shared";

export interface BinSaveInput {
  binNumber: number;
  gameGuid?: string;
  rules: BinRuleGroup;
  isCatchAll: boolean;
  isDisabled: boolean;
  overflowBin: number | null;
  isOverride?: boolean;
  overridePriority?: number | null;
  lowMatchPercent?: number | null;
  maxCopies?: number | null;
  maxCopiesBy?: string | null;
  maxCards?: number | null;
  pickList?: PickListInput | null;
  emptyIntoCollectionGuid?: string | null;
}


export type ModePicker = "matched" | "unmatched" | "field";

export interface RepackConfigInput {
  isRepackMode: boolean;
  repackSlots: RepackSlot[];
  repackUniqueBy: string | null;
  repackSiftRules: BinRuleGroup | null;
  repackMultiplePacks?: boolean;
  repackAllowedDuplicates?: number;
}

export interface AlphabetConfigInput extends AlphabetStep {
  isAlphabetMode: boolean;
  ignoredWords?: string[];
}

export interface ChaosConfigInput {
  isChaosMode: boolean;
  chaosBinSize: number | null;
}

export interface PresetStageMoves {
  moveTo: (workflow: PresetWorkflow, step: PresetWorkflowStep, name: string) => void;
  start: (workflow: PresetWorkflow, step: PresetWorkflowStep) => void;
  isPending: boolean;
  isError: boolean;
}

export interface ActivePresetWorkflowState {
  workflows: PresetWorkflow[];
  workflow: PresetWorkflow | null;
  step: PresetWorkflowStep | null;
  stageNumber: number;
  stageCount: number;
  previousStep: PresetWorkflowStep | null;
  nextStep: PresetWorkflowStep | null;
  label: string;
  presetName: (presetGuid: string) => string;
  isPending: boolean;
  isError: boolean;
  isRefetching: boolean;
  refetch: () => Promise<unknown>;
}

export interface AlphabetPassCardProps {
  set: BinSet;
  bins: BinConfig[];
}

export interface OrderSortCardProps {
  set: BinSet;
  bins: BinConfig[];
}

export interface OrderSortStepActionsProps {
  set: BinSet;
  bins: BinConfig[];
  pass: OrderSortPass;
  disabled?: boolean;
  onStepChanged?: () => void;
}

export interface OrderSortConfigUpdate {
  isPending: boolean;
  error: unknown;
  update: (config: OrderSortConfig) => Promise<boolean>;
}

export interface RuleGroupEditorProps {
  group: BinRuleGroup;
  onChange: (group: BinRuleGroup) => void;
  onRemove?: () => void;
  depth?: number;
  fieldDefinitions: FieldMeta[];
  freeformOptions: boolean;
  disabled?: boolean;
}

export interface BinLandingPreviewProps {
  binNumber: number;
  bins: BinConfig[];
  binSet: BinSet | undefined;
  fieldDefinitions: FieldMeta[];
  collectionGuid: string;
}

export interface SortTestSubject {
  card: PlayingCard;
  isFoil: boolean;
  foilType?: string | null;
  stamp?: string | null;
  scannedBinNumber?: number;
  isCardInCollection?: boolean;
}

export interface SortTestResultProps {
  subject: SortTestSubject;
  bins: BinConfig[];
  binSet: BinSet | undefined;
  fieldDefinitions: FieldMeta[];
  collectionGuid: string | undefined;
}

export interface SortTestSheetProps extends Omit<SortTestResultProps, "subject"> {
  subject: SortTestSubject | null;
  onClose: () => void;
}

export interface CardSortTestRowProps {
  collection: Collection;
  subject: SortTestSubject;
}

export interface SortTestGroupChecksProps {
  check: SortTestGroupCheck;
  fieldDefinitions: FieldMeta[];
}

export interface PickListEntriesProps {
  binGuid: string;
  pickList: PickList;
  disabled?: boolean;
}

export interface RuleListSectionProps {
  bins: BinConfig[];
  fieldDefinitions: FieldMeta[];
  warnings: RuleWarning[];
  onOpenBin: (binNumber: number) => void;
}

export interface RulesData {
  collection: Collection | null;
  gameGuid: string | undefined;
  sets: BinSet[];
  activeSet: BinSet | undefined;
  bins: BinConfig[];
  fieldDefinitions: FieldMeta[];
  binFieldDefinitions: FieldMeta[];
  freeformOptions: boolean;
  isPending: boolean;
  isError: boolean;
  refetch: () => Promise<unknown>;
  isRefetching: boolean;
}

export type ConditionSheetStep = "field" | "fieldGroup" | "details";

export interface ConditionSheetProps {
  condition: BinCondition | null;
  isNew: boolean;
  fieldDefinitions: FieldMeta[];
  freeformOptions: boolean;
  usesBuilder?: boolean;
  onSave: (condition: BinCondition) => void;
  onRemove?: () => void;
  onClose: () => void;
}

export interface ConditionRowProps {
  condition: BinCondition;
  fieldDefinitions: FieldMeta[];
  disabled?: boolean;
  usesBuilder?: boolean;
  onPress: () => void;
}

export interface ConditionDescription {
  field: string;
  predicate: string;
}

export type ConditionEditTarget = { kind: "edit"; index: number } | { kind: "new" };

export interface BinRowProps {
  bin: BinConfig;
  bins: BinConfig[];
  fieldDefinitions: FieldMeta[];
  summary?: string;
  usesBuilder?: boolean;
  warnings?: string[];
  onPress: () => void;
}

export type PresetDescriptionRouteParams = {
  guid?: string;
  mode?: "new" | "copy" | "workflow" | "workflowRename";
  gameGuid?: string;
};

export type PresetStagesRouteParams = {
  workflow?: string;
};

export interface BinSetHistoryEntry {
  guid: string;
  binSetGuid: string;
  snapshot: BinConfig[];
  createdAt: string;
}

export interface StoragePlanDraft {
  isOpen: boolean;
  locationGuids: string[];
  binAssignments: StoragePlanBinAssignments;
}

export interface RuleGroupSkeletonProps {
  rows: number;
}

export interface RuleFormSkeletonProps {
  fields: number;
}

export interface BinNumberSettingRowProps {
  title: string;
  description?: string;
  placeholder?: string;
  value: number | null;
  disabled?: boolean;
  onChange: (value: number | null) => void;
}

export interface EmptyBinRequest {
  binNumber: number;
  options: EmptyBinOptions;
}

export type BinRulesImportOutcome =
  | { status: "cancelled" | "invalid" | "wrongGame" }
  | { status: "imported"; name: string; skippedBinCount: number };
