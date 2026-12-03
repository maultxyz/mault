import type {
  LedRule,
  LedRuleColor,
  LedRuleFormValues,
  LedRuleStep,
  LedRuleTrigger,
  LedSequencePixel,
} from "@magic-vault/shared";
import type { Control, FieldErrors } from "react-hook-form";

export interface LedRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule: LedRule | null;
  trigger: LedRuleTrigger;
  gameGuid: string | undefined;
}

export interface LedRuleSectionProps {
  trigger: LedRuleTrigger;
  rules: LedRule[];
  isLoading: boolean;
  isLocked: boolean;
  canAdd: boolean;
  isEnabled: (rule: LedRule) => boolean;
  onEnabledChange: (rule: LedRule, isEnabled: boolean) => void;
  onMove: (rule: LedRule, offset: number) => void;
  onAdd: () => void;
  onEdit: (rule: LedRule) => void;
  onDelete: (rule: LedRule) => void;
}

export interface LedColorPickerProps {
  value: LedRuleColor;
  onChange: (color: LedRuleColor) => void;
  labelId: string;
}

export interface LedRuleSwatchProps {
  color: LedRuleColor;
}

export interface LedRuleListProps {
  gameGuid: string | undefined;
}

export interface LedPixelPickerProps {
  value: number[];
  onChange: (leds: number[]) => void;
  color: LedRuleColor;
  labelId: string;
}

export interface LedStripPreviewProps {
  pixels: LedSequencePixel[];
  label: string;
}

export interface LedStepEditorProps {
  control: Control<LedRuleFormValues>;
  index: number;
  stepCount: number;
  errors: FieldErrors<LedRuleFormValues>["steps"];
  onMove: (offset: number) => void;
  onRemove: () => void;
}

export interface LedLightShowEditorProps {
  control: Control<LedRuleFormValues>;
  errors: FieldErrors<LedRuleFormValues>["steps"];
  selectedStep: number;
  onSelectStep: (index: number) => void;
  canPlayOnSorter: boolean;
  showFirmwareNote: boolean;
  onPlayOnSorter: (steps: LedRuleStep[]) => void;
}

export interface LedSequencePlayback {
  elapsedMs: number | null;
  isPlaying: boolean;
  play: () => void;
  stop: () => void;
}

export interface LedRuleStepsSummaryProps {
  steps: LedRuleStep[];
}
