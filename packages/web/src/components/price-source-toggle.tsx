import {
  TOGGLE_TILE_SELECTED_CLASS,
  TOGGLE_TILE_UNSELECTED_CLASS,
} from "@/lib/constants/ui";
import type { PriceSourceToggleProps } from "@/lib/interfaces/settings";
import { cn } from "@/lib/utils";
import { useFeatureFlagLookup } from "@/features/feature-flags/api/use-feature-flag-lookup";
import { PRICE_SOURCE_FIELDS, priceSourceName, selectableOrgPriceSources } from "@magic-vault/shared";

export function PriceSourceToggle({ value, disabled = false, onChange }: PriceSourceToggleProps) {
  const isFeatureEnabled = useFeatureFlagLookup();

  return (
    <div className="flex flex-wrap gap-2">
      {selectableOrgPriceSources(isFeatureEnabled, value).map((source) => {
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
              {priceSourceName(source)}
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
