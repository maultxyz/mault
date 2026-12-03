import type { LedRuleColor, LedRuleEvent, LedRuleFormValues, LedRuleStep, PlayingCard } from "@magic-vault/shared";
import type { Control } from "react-hook-form";

export interface LedRulePlayer {
  flashForCard: (card: PlayingCard) => void;
  flashForEvent: (event: LedRuleEvent) => void;
}

export interface LedColorPickerProps {
  label: string;
  value: LedRuleColor;
  onChange: (value: LedRuleColor) => void;
}

export interface LedPixelPickerProps {
  value: number[];
  color: LedRuleColor;
  onChange: (value: number[]) => void;
  error?: string;
}

export interface LedRuleStepEditorProps {
  control: Control<LedRuleFormValues>;
  index: number;
  ledsError?: string;
}

export interface LedStripPreviewProps {
  steps: LedRuleStep[];
  selectedStep: number;
}

export interface LedStepChipsProps {
  steps: LedRuleStep[];
  selectedStep: number;
  canAddStep: boolean;
  onSelect: (index: number) => void;
  onAdd: () => void;
}
