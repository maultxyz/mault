import type { LedColorPickerProps, LedRuleSwatchProps } from "@/lib/interfaces/led-rules";
import { cn } from "@/lib/utils";
import { LED_RULE_COLOR_KEYS, LED_RULE_COLOR_SWATCHES } from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function LedRuleSwatch({ color }: LedRuleSwatchProps) {
  return (
    <span
      aria-hidden
      className="size-3.5 shrink-0 rounded-full ring-1 ring-foreground/40"
      style={{ backgroundColor: LED_RULE_COLOR_SWATCHES[color] }}
    />
  );
}

export function LedColorPicker({ value, onChange, labelId }: LedColorPickerProps) {
  const { t } = useTranslation("led-rules");
  const name = useId();
  return (
    <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-1.5">
      {LED_RULE_COLOR_KEYS.map((color) => (
        <label
          key={color}
          className={cn(
            "flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-control ring-1 ring-border transition-colors hover:bg-foreground/6 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
            value === color && "bg-foreground/6 font-medium ring-2 ring-primary",
          )}
        >
          <input
            type="radio"
            name={name}
            value={color}
            checked={value === color}
            onChange={() => onChange(color)}
            className="sr-only"
          />
          <LedRuleSwatch color={color} />
          {t(`colors.${color}`)}
        </label>
      ))}
    </div>
  );
}
