import { useConditionGrades } from "@/hooks/use-condition-scale";
import { usePriceSource } from "@/hooks/use-price-source";
import { colorSwatch } from "@/lib/card-swatches";
import type {
  PublicCardAppliedFilter,
  PublicCardAppliedFiltersOptions,
} from "@/lib/interfaces/public-cards";
import { LANGUAGE_LABELS, rarityLabel } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function usePublicCardAppliedFilters({
  filters,
  facets,
  gameKey,
  onFiltersChange,
  onClearPrice,
}: PublicCardAppliedFiltersOptions): PublicCardAppliedFilter[] {
  const { t } = useTranslation("cards");
  const conditionGrades = useConditionGrades();
  const { format } = usePriceSource();

  const listFilters = (
    key: "sets" | "rarities" | "colors" | "foilTypes" | "conditions" | "languages",
    name: string,
    labelOf: (value: string) => string,
  ): PublicCardAppliedFilter[] =>
    filters[key].map((value) => ({
      key: `${key}-${value}`,
      name,
      value: labelOf(value),
      remove: () =>
        onFiltersChange({ ...filters, [key]: filters[key].filter((selected) => selected !== value) }),
    }));

  const { minPrice, maxPrice } = filters;
  const priceText =
    minPrice !== null && maxPrice !== null
      ? t("cardFilters.summary.between", { min: format(minPrice), max: format(maxPrice) })
      : minPrice !== null
        ? t("cardFilters.summary.atLeast", { min: format(minPrice) })
        : maxPrice !== null
          ? t("cardFilters.summary.atMost", { max: format(maxPrice) })
          : null;

  return [
    ...(priceText
      ? [{ key: "price", name: t("publicBrowse.priceFilter"), value: priceText, remove: onClearPrice }]
      : []),
    ...listFilters(
      "sets",
      t("publicBrowse.setFilter"),
      (code) => facets?.sets.find((set) => set.code === code)?.name || code.toUpperCase(),
    ),
    ...listFilters("rarities", t("publicBrowse.rarityFilter"), rarityLabel),
    ...listFilters(
      "colors",
      t("publicBrowse.colorFilter"),
      (color) => colorSwatch(color, gameKey).label,
    ),
    ...(filters.finish === "all"
      ? []
      : [
          {
            key: "finish",
            name: t("publicBrowse.finishFilter"),
            value: t(filters.finish === "foil" ? "publicBrowse.finishFoil" : "publicBrowse.finishNonFoil"),
            remove: () => onFiltersChange({ ...filters, finish: "all" }),
          },
        ]),
    ...listFilters("foilTypes", t("publicBrowse.foilTypeFilter"), (foilType) => foilType),
    ...listFilters("conditions", t("condition.label"), conditionGrades.labelOfGrade),
    ...listFilters(
      "languages",
      t("publicBrowse.languageFilter"),
      (language) => LANGUAGE_LABELS[language] ?? language,
    ),
  ];
}
