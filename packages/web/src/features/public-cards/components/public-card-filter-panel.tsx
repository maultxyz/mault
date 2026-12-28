import { LANGUAGE_LABELS } from "@magic-vault/shared";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Button } from "@/components/ui/button";
import { PublicCardFilterSkeletons } from "@/features/public-cards/components/public-card-filter-skeletons";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  CardFilterCheckboxGroup,
  CardFilterRadioGroup,
} from "@/components/card-filter-groups";
import { cn } from "@/lib/utils";
import { colorSwatch } from "@/lib/card-swatches";
import {
  PUBLIC_CARD_FILTER_LEGEND_CLASS,
  PUBLIC_CARD_FILTER_SEARCHABLE_MIN_OPTIONS,
} from "@/lib/constants/public-cards";
import type { PublicCardFilterPanelProps } from "@/lib/interfaces/public-cards";
import {
  CARD_CONDITIONS,
  isCardCondition,
  rarityLabel,
  sortRarities,
  type PublicCardFinish,
} from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function PublicCardFilterPanel({
  info,
  facets,
  isLoading,
  gameKey,
  isHeadingHidden = false,
  activeFilterCount,
  filters,
  onFiltersChange,
  minPriceInput,
  maxPriceInput,
  onMinPriceInputChange,
  onMaxPriceInputChange,
  onClear,
}: PublicCardFilterPanelProps) {
  const { t } = useTranslation("cards");
  const { t: tCards } = useTranslation("cards");
  const minPriceId = useId();
  const maxPriceId = useId();
  const conditions = [...(facets?.conditions ?? [])].sort(
    (left, right) =>
      CARD_CONDITIONS.indexOf(left.key as (typeof CARD_CONDITIONS)[number]) -
      CARD_CONDITIONS.indexOf(right.key as (typeof CARD_CONDITIONS)[number]),
  );
  const finishOptions: { key: PublicCardFinish; label: string; count?: number }[] = [
    { key: "all", label: t("publicBrowse.finishAll") },
    { key: "nonfoil", label: t("publicBrowse.finishNonFoil"), count: facets?.nonFoilCount },
    { key: "foil", label: t("publicBrowse.finishFoil"), count: facets?.foilCount },
  ];

  return (
    <div className="flex min-w-0 shrink-0 flex-col gap-5 md:gap-3">
      <div className="flex items-center gap-2">
        <h2
          className={cn(
            "min-w-0 truncate font-heading text-sm font-semibold",
            isHeadingHidden && "sr-only",
          )}
        >
          {t("publicBrowse.filtersHeading")}
        </h2>
        {activeFilterCount > 0 && (
          <Button variant="ghost" className="ml-auto shrink-0" onClick={onClear}>
            {t("publicBrowse.clearFilters", { count: activeFilterCount })}
          </Button>
        )}
      </div>
      {info.showsPrices && (
        <fieldset className="flex min-w-0 flex-col">
          <legend className={PUBLIC_CARD_FILTER_LEGEND_CLASS}>
            {t("publicBrowse.priceFilter")}
          </legend>
          <div className="grid min-w-0 grid-cols-2 gap-1.5">
            <Field className="min-w-0">
              <FieldLabel htmlFor={minPriceId}>{t("publicBrowse.minPrice")}</FieldLabel>
              <Input
                id={minPriceId}
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={minPriceInput}
                onChange={(event) => onMinPriceInputChange(event.target.value)}
              />
            </Field>
            <Field className="min-w-0">
              <FieldLabel htmlFor={maxPriceId}>{t("publicBrowse.maxPrice")}</FieldLabel>
              <Input
                id={maxPriceId}
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={maxPriceInput}
                onChange={(event) => onMaxPriceInputChange(event.target.value)}
              />
            </Field>
          </div>
        </fieldset>
      )}
      {isLoading ? (
        <SkeletonStatus className="flex flex-col gap-5 md:gap-3">
          <PublicCardFilterSkeletons />
        </SkeletonStatus>
      ) : (
        <>
          <CardFilterCheckboxGroup
            legend={t("publicBrowse.setFilter")}
            searchPlaceholder={
              (facets?.sets.length ?? 0) > PUBLIC_CARD_FILTER_SEARCHABLE_MIN_OPTIONS
                ? t("publicBrowse.findSet")
                : undefined
            }
            options={(facets?.sets ?? []).map(({ code, name, count }) => ({
              key: code,
              label: name || code,
              count,
            }))}
            selected={filters.sets}
            onChange={(sets) => onFiltersChange({ ...filters, sets })}
          />
          <CardFilterRadioGroup
            legend={t("publicBrowse.finishFilter")}
            name="finish"
            value={filters.finish}
            onChange={(finish) => onFiltersChange({ ...filters, finish })}
            options={finishOptions}
          />
          {(facets?.foilTypes.length ?? 0) > 1 && (
            <CardFilterCheckboxGroup
              legend={t("publicBrowse.foilTypeFilter")}
              options={(facets?.foilTypes ?? []).map(({ key, count }) => ({ key, label: key, count }))}
              selected={filters.foilTypes}
              onChange={(foilTypes) => onFiltersChange({ ...filters, foilTypes })}
            />
          )}
          <CardFilterCheckboxGroup
            legend={tCards("condition.label")}
            options={conditions.map(({ key, count }) => ({
              key,
              label: isCardCondition(key) ? tCards(`condition.names.${key}`) : key,
              count,
            }))}
            selected={filters.conditions}
            onChange={(selectedConditions) =>
              onFiltersChange({ ...filters, conditions: selectedConditions })
            }
          />
          {(facets?.languages.length ?? 0) > 1 && (
            <CardFilterCheckboxGroup
              legend={t("publicBrowse.languageFilter")}
              options={(facets?.languages ?? []).map(({ key, count }) => ({
                key,
                label: LANGUAGE_LABELS[key] ?? key,
                count,
              }))}
              selected={filters.languages}
              onChange={(languages) => onFiltersChange({ ...filters, languages })}
            />
          )}
          <CardFilterCheckboxGroup
            legend={t("publicBrowse.rarityFilter")}
            options={sortRarities(facets?.rarities ?? []).map(({ key, count }) => ({
              key,
              label: rarityLabel(key),
              count,
            }))}
            selected={filters.rarities}
            onChange={(rarities) => onFiltersChange({ ...filters, rarities })}
          />
          <CardFilterCheckboxGroup
            legend={t("publicBrowse.colorFilter")}
            options={(facets?.colors ?? []).map(({ key, count }) => ({
              key,
              label: colorSwatch(key, gameKey).label,
              count,
            }))}
            selected={filters.colors}
            onChange={(colors) => onFiltersChange({ ...filters, colors })}
          />
        </>
      )}
    </div>
  );
}
