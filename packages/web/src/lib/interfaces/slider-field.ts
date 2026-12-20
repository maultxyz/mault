import type { ReactNode } from "react";

export interface SliderNumberInputProps {
  value: number;
  min: number;
  max: number;
  decimals?: number;
  unit?: ReactNode;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  disabled?: boolean;
  onCommit: (value: number) => void;
}

export type SliderFieldNumberInput = Partial<
  Pick<SliderNumberInputProps, "value" | "min" | "max" | "decimals" | "unit" | "onCommit">
> & { note?: ReactNode };

export interface SliderFieldProps {
  label: ReactNode;
  valueLabel: ReactNode;
  numberInput?: SliderFieldNumberInput;
  description?: ReactNode;
  badge?: ReactNode;
  min: number;
  max: number;
  step?: number;
  value: number;
  disabled?: boolean;
  onValueChange: (value: number) => void;
  onValueCommitted?: (value: number) => void;
  className?: string;
  children?: ReactNode;
}

export interface RawStepperRowProps {
  value: number;
  min: number;
  max?: number;
  bigStep: number;
  smallStep: number;
  disabled: boolean;
  onChange: (value: number) => void;
  valueLabel: ReactNode;
}
