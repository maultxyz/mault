import { InfoTooltip } from "@/components/info-tooltip";
import { SliderNumberInput } from "@/components/slider-number-input";
import { Slider } from "@/components/ui/slider";
import type { SliderFieldProps } from "@/lib/interfaces/slider-field";
import { cn } from "@/lib/utils";
import { useId } from "react";

export function SliderField({
  label,
  valueLabel,
  numberInput,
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
        {numberInput ? (
          <span className="flex items-center gap-2">
            {numberInput.note && (
              <span className="text-xs text-foreground/70">{numberInput.note}</span>
            )}
            <SliderNumberInput
              ariaLabelledBy={labelId}
              value={numberInput.value ?? value}
              min={numberInput.min ?? min}
              max={numberInput.max ?? max}
              decimals={numberInput.decimals}
              unit={numberInput.unit}
              disabled={disabled}
              onCommit={
                numberInput.onCommit ??
                ((typed) => {
                  onValueChange(typed);
                  onValueCommitted?.(typed);
                })
              }
            />
          </span>
        ) : (
          <span className="text-sm font-semibold tabular-nums">{valueLabel}</span>
        )}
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
