import {
  TOGGLE_TILE_SELECTED_CLASS,
  TOGGLE_TILE_UNSELECTED_CLASS,
} from "@/lib/constants/ui";
import type { ConditionScaleToggleProps } from "@/lib/interfaces/settings";
import { cn } from "@/lib/utils";
import { CONDITION_SCALES } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function ConditionScaleToggle({ value, disabled = false, onChange }: ConditionScaleToggleProps) {
  const { t } = useTranslation("settings");

  return (
    <div className="flex flex-wrap gap-2">
      {CONDITION_SCALES.map((scale) => {
        const isSelected = value === scale;
        return (
          <button
            key={scale}
            type="button"
            disabled={disabled}
            onClick={() => onChange(scale)}
            aria-pressed={isSelected}
            className={cn(
              "flex flex-col items-center gap-1 rounded-lg border p-3 w-44 transition-colors motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-60",
              isSelected ? TOGGLE_TILE_SELECTED_CLASS : TOGGLE_TILE_UNSELECTED_CLASS,
            )}
          >
            <span className="text-xs font-medium">{t(`conditionScale.scales.${scale}.name`)}</span>
            <span className="text-2xs leading-tight text-foreground/70">
              {t(`conditionScale.scales.${scale}.grades`)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
