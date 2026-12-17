import type {
  LedRule,
  LedRuleColor,
  LedRuleFormValues,
  LedRuleStep,
  LedRuleTrigger,
  LedSequencePixel,
  SoundClip,
} from "@magic-vault/shared";
import type { Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import type { Control, FieldErrors } from "react-hook-form";

export interface LedRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule: LedRule | null;
  trigger: LedRuleTrigger;
  gameGuid: string | undefined;
  withSounds: boolean;
  clips: SoundClip[];
}

export interface LedRuleSectionProps {
  trigger: LedRuleTrigger;
  rules: LedRule[];
  withSounds: boolean;
  clips: SoundClip[];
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

export interface LedRulesTransferSectionProps {
  rules: LedRule[];
  gameGuid: string | undefined;
  withSounds: boolean;
  canImport: boolean;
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

export interface RuleOutputPanelProps {
  icon: Icon;
  title: string;
  description: string;
  action?: ReactNode;
  children?: ReactNode;
}

export interface LedRuleStepsSummaryProps {
  steps: LedRuleStep[];
}
