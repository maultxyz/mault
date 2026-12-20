import { Input } from "@/components/ui/input";
import type { SliderNumberInputProps } from "@/lib/interfaces/slider-field";
import { formatTypedSliderValue, typedSliderValue } from "@magic-vault/shared";
import { useState, type KeyboardEvent } from "react";

export function SliderNumberInput({
  value,
  min,
  max,
  decimals = 0,
  unit,
  ariaLabel,
  ariaLabelledBy,
  disabled,
  onCommit,
}: SliderNumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const shownValue = formatTypedSliderValue(value, decimals);

  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    const next = typedSliderValue(draft, { min, max, decimals });
    if (next !== null && next !== Number(shownValue)) onCommit(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
    } else if (event.key === "Escape" && draft !== null) {
      event.preventDefault();
      event.stopPropagation();
      setDraft(null);
    }
  };

  return (
    <span className="flex items-center gap-1 text-xs text-foreground/70">
      <Input
        type="text"
        inputMode={decimals > 0 || min < 0 ? "decimal" : "numeric"}
        autoComplete="off"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        disabled={disabled}
        value={draft ?? shownValue}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        className="w-20 text-right font-semibold text-foreground tabular-nums"
      />
      {unit}
    </span>
  );
}
