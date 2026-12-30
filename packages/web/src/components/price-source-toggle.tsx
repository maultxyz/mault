import {
  TOGGLE_TILE_SELECTED_CLASS,
  TOGGLE_TILE_UNSELECTED_CLASS,
} from "@/lib/constants/ui";
import type { PriceSourceToggleProps } from "@/lib/interfaces/settings";
import { cn } from "@/lib/utils";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { MANAPOOL_PRICES_FLAG } from "@/lib/constants/bins";
import { PRICE_SOURCE_FIELDS, selectableOrgPriceSources } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PriceSourceToggle({ value, disabled = false, onChange }: PriceSourceToggleProps) {
  const { t } = useTranslation("settings");
  const isManapoolPriceSourceReleased = useFeatureFlag(MANAPOOL_PRICES_FLAG);

  return (
    <div className="flex flex-wrap gap-2">
      {selectableOrgPriceSources(isManapoolPriceSourceReleased, value).map((source) => {
        const isSelected = value === source;
        return (
          <button
            key={source}
            type="button"
            disabled={disabled}
            onClick={() => onChange(source)}
            aria-pressed={isSelected}
            className={cn(
              "flex flex-col items-center gap-1 rounded-lg border p-3 w-36 transition-colors motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-60",
              isSelected
                ? TOGGLE_TILE_SELECTED_CLASS
                : TOGGLE_TILE_UNSELECTED_CLASS,
            )}
          >
            <span className="text-xs font-medium">
              {t(`pricing.sources.${source}`)}
            </span>
            <span className="text-2xs leading-tight text-foreground/70">
              {PRICE_SOURCE_FIELDS[source].currency}
            </span>
          </button>
        );
      })}
    </div>
  );
}
