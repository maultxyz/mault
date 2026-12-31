import type { Control } from "react-hook-form";
import type {
  PresetWorkflowStagesFormValues,
} from "@/schemas/sort-bins.schema";
import type {
  AlphabetStep,
  BinCondition,
  BinConfig,
  BinRuleGroup,
  BinSet,
  CheckFirstMoveDirection,
  DefaultBinInit,
  OrderSortConfig,
  OrderSortList,
  OrderSortPass,
  OrderSortSection,
  EmptyAllBinsOptions,
  EmptyBinOptions,
  FieldMeta,
  FieldOption,
  Game,
  PickList,
  PickListInput,
  PlayingCard,
  PlayingCardWithDistance,
  SortTestGroupCheck,
  PresetWorkflow,
  PresetWorkflowStep,
  RepackConfigPatch,
  ScanOnlyConfig,
  StorageLocation,
  StoragePlanBinAssignments,
  StoragePlanBinClaim,
  StoragePlanRow,
} from "@magic-vault/shared";
import type { ReactNode } from "react";
import type { BinConfigFormValues } from "@/schemas/sort-bins.schema";

export interface BinConfigSaveInput {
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
  pickList?: PickListInput | null;
  repackPriority?: number | null;
  emptyIntoCollectionGuid?: string | null;
}

export interface OrderSortPassState {
  isActive: boolean;
  list: OrderSortList | null;
  sections: OrderSortSection[];
  conditions: string[];
  pass: OrderSortPass | null;
  nextSiblingPath: number[] | null;
  passForPath: (path: number[]) => OrderSortPass | null;
  goToPath: (path: number[]) => Promise<boolean>;
  setConditions: (conditions: string[]) => Promise<boolean>;
  importFile: (file: File) => Promise<boolean>;
}

export interface OrderSortStepActionsProps {
  pass: OrderSortPass;
  nextSiblingPath: number[] | null;
  disabled: boolean;
  onChoose: (path: number[]) => void;
}

export interface OrderSortStepDialogProps {
  pendingPath: number[] | null;
  onClose: () => void;
}

export interface BinPassLabel {
  label: string;
  description: string;
}

export interface BinModeDraft {
  autoAssignField: string | null;
  scanOnly: boolean;
  scanOnlyMatchedBin: number | null;
  scanOnlyUnmatchedBin: number | null;
  isRepackMode: boolean;
  isAlphabetMode: boolean;
  alphabetIgnoredWordsText: string;
  isOrderSortMode: boolean;
  isChaosMode: boolean;
  chaosBinSize: number | null;
  skipSaving: boolean;
  isResortMode: boolean;
  matchGameKeys: string[];
  fillStorageLocationGuids: string[];
  fillStorageLocationBins: StoragePlanBinAssignments;
}

export interface EmptyBinResultExtras {
  assignedCount?: number;
  storedLocationGuid?: string | null;
  movedToCollectionCount?: number;
}

export interface ChaosConfig {
  isChaosMode: boolean;
  chaosBinSize: number | null;
}

export interface AlphabetConfig {
  isAlphabetMode: boolean;
  alphabetPass: number;
  alphabetPrefix?: string;
  alphabetIgnoredWords?: string[];
}

export interface AlphabetPassState {
  isActive: boolean;
  prefix: string;
  nextStep: AlphabetStep | null;
  previousStep: AlphabetStep | null;
  pass: number;
  passCount: number;
  labels: Map<number, string>;
  singleLetterLabels: string[];
  sortsOneLetterPerBin: boolean;
  from: string | undefined;
  to: string | undefined;
  nextPile: string | null;
  isLastPass: boolean;
}

export interface PresetWorkflowStepMove {
  workflow: PresetWorkflow;
  step: PresetWorkflowStep;
}

export interface SortingPasses {
  isEnabled: boolean;
  workflow: PresetWorkflow | null;
  steps: PresetWorkflowStep[];
  shownStep: PresetWorkflowStep | null;
  shownNumber: number;
  runningStep: PresetWorkflowStep | null;
}

export interface AddPassDialogProps {
  open: boolean;
  onClose: () => void;
}

export interface RemovePassDialogProps {
  step: PresetWorkflowStep;
  number: number;
  open: boolean;
  onClose: () => void;
}

export interface PassSavingDialogProps {
  workflow: PresetWorkflow;
  step: PresetWorkflowStep;
  number: number;
  open: boolean;
  onClose: () => void;
}

export interface ManagePassesDialogProps {
  workflow: PresetWorkflow;
  open: boolean;
  onClose: () => void;
}

export interface PresetStageMoveDialogProps {
  move: PresetWorkflowStepMove | null;
  onClose: () => void;
}

export interface ActivePresetWorkflowState {
  workflow: PresetWorkflow | null;
  step: PresetWorkflowStep | null;
  stageNumber: number;
  stageCount: number;
  previousStep: PresetWorkflowStep | null;
  nextStep: PresetWorkflowStep | null;
  label: string;
}

export type PresetPickerItem =
  | {
      kind: "preset";
      guid: string;
      name: string;
      preset: BinSet;
    }
  | {
      kind: "workflow";
      guid: string;
      name: string;
      workflow: PresetWorkflow;
    };

export interface PendingPresetSwitch {
  item: PresetPickerItem;
  bins: { binNumber: number; count: number }[];
}

export interface SwitchPresetEmptyBinsDialogProps {
  pendingSwitch: PendingPresetSwitch | null;
  onSwitch: () => void;
  onCancel: () => void;
}

export interface PresetWorkflowStageCardProps {
  workflow: PresetWorkflow;
  control: Control<PresetWorkflowStagesFormValues>;
  index: number;
  stageCount: number;
  isDirty: boolean;
  onSwitch: (move: PresetWorkflowStepMove) => void;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
}

export interface PresetWorkflowRenameDialogProps {
  workflow: PresetWorkflow;
  open: boolean;
  onClose: () => void;
}

export interface BinRuleTransferDialogProps {
  source: BinConfig;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export type SortTestView = "search" | "result";

export interface SortTestButtonProps {
  disabled: boolean;
}

export interface SortTestResultProps {
  card: PlayingCard | PlayingCardWithDistance;
  isFoil: boolean;
  foilType?: string | null;
  scannedBinNumber?: number;
  isCardInCollection?: boolean;
  unsavedRules?: Pick<RulePreview, "binSet" | "configs">;
}

export interface CardSortTestButtonProps {
  card: PlayingCardWithDistance;
  isFoil: boolean;
  foilType?: string | null;
  scannedBinNumber?: number;
  collectionGuid?: string;
}

export interface SortTestGroupCheckListProps {
  check: SortTestGroupCheck;
}

export interface MobilePresetListProps {
  onPresetChosen: () => void;
}

export interface AlphabetPassDialogProps {
  pending: AlphabetStep | null;
  onClose: () => void;
}

export interface GameSortBinAssignment {
  binNumber: number;
  gameKey: string | null;
}

export interface GameSortBinsFormValues {
  bins: { binNumber: number; gameValue: string }[];
}

export interface BinConfigsContextValue {
  configs: BinConfig[];
  sets: BinSet[];
  fieldDefinitions: FieldMeta[];
  ruleFieldDefinitions: FieldMeta[];
  gameKey: string | null;
  hasGame: boolean;
  hasCollection: boolean;
  sortsByGame: boolean;
  apiDocsUrl: string | null;
  isPending: boolean;
  isActivating: boolean;
  isPresetMutating: boolean;
  hasCatchAll: boolean;
  selectedBin: number;
  selectedSet?: BinSet;
  setSelectedBin: (bin: number) => void;
  isBinFormDirty: boolean;
  setBinFormDirty: (dirty: boolean) => void;
  selectedConfig: BinConfig;
  save: (input: BinConfigSaveInput) => void;
  emptyBin: (binNumber: number, options?: EmptyBinOptions) => Promise<boolean>;
  emptyAllBins: (
    binNumbers: number[],
    options?: EmptyAllBinsOptions,
  ) => Promise<boolean>;
  usesRuleBuilder: boolean;
  usesBinCopyRules: boolean;
  keepsBinDrafts: boolean;
  binDrafts: BinDrafts;
  draftConfigs: BinConfig[];
  setBinDraft: (binNumber: number, values: BinConfigFormValues | null) => void;
  clearBinDrafts: () => void;
  saveAsync: (input: BinConfigSaveInput) => Promise<boolean>;
  activateSet: (guid: string) => Promise<boolean>;
  createSet: (name: string) => Promise<void>;
  importSet: (name: string, bins: DefaultBinInit[]) => Promise<boolean>;
  saveSet: (name: string) => Promise<void>;
  renameSet: (guid: string, name: string, description: string) => Promise<void>;
  deleteSet: (guid: string) => Promise<void>;
  setAutoAssignField: (field: string | null) => Promise<void>;
  resetAutoAssign: () => Promise<void>;
  setScanOnly: (config: ScanOnlyConfig) => Promise<void>;
  setRepackConfig: (config: RepackConfigPatch) => Promise<boolean>;
  setAlphabetPass: (step: AlphabetStep) => Promise<void>;
  setOrderSortConfig: (config: OrderSortConfig) => Promise<boolean>;
  effectiveMode: BinModeDraft;
  isModeDirty: boolean;
  isSavingMode: boolean;
  stageMode: (patch: Partial<BinModeDraft>) => void;
  saveMode: () => Promise<void>;
  saveGameSortBins: (assignments: GameSortBinAssignment[]) => Promise<boolean>;
  discardMode: () => void;
}

export interface ScanOnlyBinSelectProps {
  id: string;
  label: string;
  description: string;
  value: number;
  binNumbers: number[];
  disabled: boolean;
  onChange: (binNumber: number) => void;
}

export interface BinCardProps {
  config: BinConfig;
  showPickList?: boolean;
  active?: boolean;
  isAutoAssign?: boolean;
  isScanOnly?: boolean;
  isScanOnlyTarget?: boolean;
  isChaosMode?: boolean;
  passLabel?: string | null;
  passDescription?: string;
  repackPriority?: number | null;
  showOverflow?: boolean;
  overflowSources?: number[];
  disabled?: boolean;
  hasUnsavedChanges?: boolean;
  warningCount?: number;
  recentCardCount?: number | null;
  onClick: () => void;
  className?: string;
}

export interface ConditionRowProps {
  condition: BinCondition;
  onChange: (updated: BinCondition) => void;
  onRemove: () => void;
}

export type PresetDialog =
  | "create"
  | "rename"
  | "delete"
  | "history"
  | "resetAutoAssign";

export interface PresetActionDialogsProps {
  openDialog: PresetDialog | null;
  onOpenDialogChange: (dialog: PresetDialog | null) => void;
}

export interface RuleLogicBuilderProps {
  emptyMessage?: string;
  group: BinRuleGroup;
  onChange: (group: BinRuleGroup) => void;
  openConditionId: string | null;
  onOpenConditionChange: (conditionId: string | null) => void;
  onAddCondition: (fieldMeta: FieldMeta) => BinCondition;
}

export interface RuleConditionsEditorProps {
  group: BinRuleGroup;
  onChange: (group: BinRuleGroup) => void;
}

export interface RuleGroupEditorProps {
  group: BinRuleGroup;
  onChange: (updated: BinRuleGroup) => void;
  onRemove?: () => void;
  depth?: number;
}

export type BinSortSource = "rules" | "pickList";

export interface BinPickListFieldsProps {
  control: Control<BinConfigFormValues>;
  binGuid?: string;
  savedPickList?: PickList | null;
}

export interface PickListImport {
  decklist: string;
  entryCount: number;
  skippedRows: number;
}

export interface PickListProgressProps {
  binGuid: string;
  pickList: PickList;
  canAdjust?: boolean;
}

export interface BinRulesMenuProps {
  className?: string;
}

export interface BinLocationDiagramProps {
  binNumber?: number;
  inverted?: boolean;
}

export interface SortingRulesIntroProps {
  className?: string;
}

export interface BinEmptyIntoCollectionRowProps {
  control: Control<BinConfigFormValues>;
  gameGuid: string | undefined;
}

export interface BinSettingRowProps {
  id?: string;
  label: string;
  description?: string;
  control?: ReactNode;
  children?: ReactNode;
}

export interface PresetsMutationOptions {
  showServerMessage?: boolean;
  onApplied?: () => void;
}

export interface SortingModeToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
  badge?: ReactNode;
  className?: string;
  dataTour?: string;
}

export type MobileBinsScreen = "overview" | "bin" | "mode" | "repack" | "order";

export interface BinListProps {
  onOpenBin?: (binNumber: number) => void;
}

export interface BinConfigPanelProps {
  showTitle?: boolean;
  hidesRules?: boolean;
}

export interface BinBoardProps {
  onOpenBin: (binNumber: number) => void;
}

export interface RuleFieldGroupSelectProps {
  condition: BinCondition;
  fieldDefinitions: FieldMeta[];
  onChange: (condition: BinCondition) => void;
  className?: string;
}

export interface ConditionOperatorSelectProps {
  condition: BinCondition;
  fieldMeta: FieldMeta;
  onChange: (condition: BinCondition) => void;
  className?: string;
}

export interface ConditionChipProps {
  condition: BinCondition;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onChange: (condition: BinCondition) => void;
  onRemove: () => void;
}

export interface UnavailableRuleFieldLabelProps {
  fieldMeta: FieldMeta;
}

export interface AddConditionMenuProps {
  label: string;
  ariaLabel: string;
  variant?: "outline" | "ghost";
  disabled?: boolean;
  onPick: (fieldMeta: FieldMeta) => void;
}

export interface LogicDiagramProps {
  group: BinRuleGroup;
  depth?: number;
  openConditionId: string | null;
  onOpenConditionChange: (conditionId: string | null) => void;
  onChange: (group: BinRuleGroup) => void;
  onAddCondition: (fieldMeta: FieldMeta) => BinCondition;
}

export interface FlowEditor {
  updateBin: (
    binNumber: number,
    update: (values: BinConfigFormValues) => BinConfigFormValues,
  ) => void;
  updateRules: (
    binNumber: number,
    update: (rules: BinRuleGroup) => BinRuleGroup | null,
  ) => void;
  createCondition: (fieldMeta: FieldMeta) => BinCondition;
  panelSeed: number;
  openConditionId: string | null;
  setOpenConditionId: (conditionId: string | null) => void;
}

export interface RenameSetInput {
  guid: string;
  name: string;
  description: string;
}

export type BinsPageView = "rules" | "storage";

export interface AutoAssignPanelProps {
  onOpenStoragePlan?: () => void;
}

export interface StoragePlanSummaryRowProps {
  onOpen: () => void;
}

export interface StoragePlanBinsStripProps {
  claims: StoragePlanBinClaim[];
  className?: string;
}

export interface StoragePlanStatusBadgeProps {
  row: StoragePlanRow;
}

export interface StoragePlanBinSelectProps {
  id?: string;
  label?: string;
  assignedBinNumbers: number[];
  binNumbers: number[];
  disabled?: boolean;
  className?: string;
  onChange: (binNumbers: number[]) => void;
}

export interface StoragePlanFillProps {
  row: StoragePlanRow;
  className?: string;
}

export interface StoragePlanRowActionsProps {
  row: StoragePlanRow;
  rowCount: number;
  disabled: boolean;
  onMove: (offset: number) => void;
  onEdit: () => void;
  onRemove: () => void;
}

export interface StoragePlanDialogsState {
  addOpen: boolean;
  setAddOpen: (open: boolean) => void;
  seriesOpen: boolean;
  setSeriesOpen: (open: boolean) => void;
  editingLocation: StorageLocation | null;
  setEditingLocation: (location: StorageLocation | null) => void;
}

export interface StoragePlanDialogsProps {
  dialogs: StoragePlanDialogsState;
}

export interface AddStorageLocationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locations: StorageLocation[];
  binNumbers: number[] | null;
  onAdd: (locationGuids: string[], assignedBinNumbers: number[]) => void;
}

export type BinDrafts = Record<number, BinConfigFormValues>;

export interface BinSaveContext {
  rulesLocked: boolean;
  autoAssignField: string | null;
  isClaimedOverflow: boolean;
}

export interface ConditionValueInputProps {
  condition: BinCondition;
  fieldMeta: FieldMeta;
  isFreeformOptions: boolean;
  onChange: (value: string | number | string[]) => void;
  usesSearchableValues?: boolean;
}

export interface MultiValueComboboxProps {
  options: FieldOption[];
  value: string[];
  onChange: (value: string[]) => void;
}

export interface RuleFieldScope {
  fieldDefinitions: FieldMeta[];
  cardLanguage: string | undefined;
}

export interface GameRuleFieldOptions {
  game: Game | null | undefined;
  matchedGameOptions?: FieldOption[];
  languageUnavailableReason?: string;
}

export interface RulePreviewCard {
  scanId: string;
  name: string;
  image: PlayingCard["image"];
  binNumber: number | null;
  card: PlayingCard;
  isFoil: boolean;
  foilType: string | null;
}

export interface RulePreview {
  cards: RulePreviewCard[];
  countByBin: Map<number, number>;
  binSet: BinSet | null;
  configs: BinConfig[];
  isLoading: boolean;
  isError: boolean;
}

export interface BinMatchPreviewProps {
  binNumber: number;
}

export interface CheckFirstOrderControlProps {
  position: number;
  count: number;
  onMove: (direction: CheckFirstMoveDirection) => void;
}
