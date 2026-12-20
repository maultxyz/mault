import { InfoTooltip } from "@/components/info-tooltip";
import { Slider } from "@/components/ui/slider";
import type { SliderFieldProps } from "@/lib/interfaces/slider-field";
import { cn } from "@/lib/utils";
import { useId } from "react";

export function SliderField({
  label,
  valueLabel,
  description,
  badge,
  min,
  max,
  step = 1,
  value,
  disabled,
  onValueChange,
  onValueCommitted,
  className,
  children,
}: SliderFieldProps) {
  const labelId = useId();
  const valueText =
    typeof valueLabel === "string" || typeof valueLabel === "number"
      ? String(valueLabel)
      : undefined;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium">
          <span id={labelId}>{label}</span>
          {description && <InfoTooltip description={description} />}
          {badge}
        </span>
        <span className="text-sm font-semibold tabular-nums">{valueLabel}</span>
      </div>
      <Slider
        aria-labelledby={labelId}
        getAriaValueText={valueText ? () => valueText : undefined}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={value}
        onValueChange={onValueChange}
        onValueCommitted={onValueCommitted}
      />
      {children}
    </div>
  );
}
