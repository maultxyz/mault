import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ConditionMultipliersSettingProps } from "@/lib/interfaces/settings";
import { cn } from "@/lib/utils";
import {
  CARD_CONDITIONS,
  CONDITION_MULTIPLIER_MAX,
  CONDITION_MULTIPLIER_MIN,
  conditionMultiplierLabel,
  DEFAULT_CARD_CONDITION,
  DEFAULT_CONDITION_SCALE,
  type ConditionGradeLabels,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function ConditionMultipliersSetting({
  value,
  disabled,
  errors,
  layout = "list",
  conditionScale = DEFAULT_CONDITION_SCALE,
  onChange,
}: ConditionMultipliersSettingProps) {
  const { t } = useTranslation("settings");
  const { t: tCards } = useTranslation("cards");
  const isRow = layout === "row";
  const conditionLabels: ConditionGradeLabels = {
    tcgplayer: (condition) => tCards(`condition.names.${condition}`),
    cardmarket: (grade) => tCards(`condition.cardmarketNames.${grade}`),
  };

  return (
    <div className="flex flex-col gap-2">
      <div className={isRow ? "flex flex-wrap gap-x-4 gap-y-2" : "rounded-lg border divide-y"}>
        {CARD_CONDITIONS.map((condition) => {
          const isBase = condition === DEFAULT_CARD_CONDITION;
          const current = value[condition];
          const label = conditionMultiplierLabel(condition, conditionScale, conditionLabels);
          return (
            <label
              key={condition}
              className={cn(
                "flex",
                isRow ? "flex-col gap-1" : "items-center justify-between gap-3 px-3 py-2",
              )}
            >
              <span className={isRow ? "text-xs text-foreground/70" : "text-sm"}>
                {label}
              </span>
              <span className="flex items-center gap-2">
                <Input
                  type="number"
                  min={CONDITION_MULTIPLIER_MIN}
                  max={CONDITION_MULTIPLIER_MAX}
                  step={1}
                  className="w-20"
                  disabled={disabled || isBase}
                  aria-label={label}
                  value={Number.isNaN(current) ? "" : current}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      [condition]:
                        e.target.value === ""
                          ? Number.NaN
                          : Number(e.target.value),
                    })
                  }
                />
                <span className="text-xs text-foreground/70">%</span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="text-2xs text-foreground/70">
        {t("conditionPricing.baseNote")}
      </p>
      <FieldError errors={errors} />
    </div>
  );
}
