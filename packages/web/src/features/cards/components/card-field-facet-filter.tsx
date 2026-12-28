import { CardFilterCheckboxGroup, CardFilterRadioGroup } from "@/components/card-filter-groups";
import { CardRangeFilter } from "@/features/cards/components/card-range-filter";
import { CardTextFilter } from "@/features/cards/components/card-text-filter";
import { PUBLIC_CARD_FILTER_SEARCHABLE_MIN_OPTIONS } from "@/lib/constants/public-cards";
import type { CardFieldFacetFilterProps } from "@/lib/interfaces/cards";
import {
  readCardFieldFacet,
  withCardFieldFacet,
  type CardFieldFacetValue,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function CardFieldFacetFilter({ field, conditions, onConditionsChange }: CardFieldFacetFilterProps) {
  const { t } = useTranslation("cards");
  const facet = readCardFieldFacet(conditions, field);
  const change = (value: CardFieldFacetValue) => onConditionsChange(withCardFieldFacet(conditions, field, value));

  if (facet.kind === "options") {
    const options = field.options ?? [];
    return (
      <div className="flex flex-col gap-2">
        <CardFilterCheckboxGroup
          legend={field.label}
          hidesLegend
          searchPlaceholder={
            options.length > PUBLIC_CARD_FILTER_SEARCHABLE_MIN_OPTIONS
              ? t("cardFilters.findValue", { name: field.label })
              : undefined
          }
          options={options.map((option) => ({ key: option.value, label: option.label }))}
          selected={facet.values}
          onChange={(values) => change({ ...facet, values })}
        />
        {field.type === "set" && facet.values.length > 1 && (
          <CardFilterRadioGroup
            legend={t("cardFilters.match.label")}
            name={`${field.field}-match`}
            value={facet.matchesAll ? "all" : "any"}
            onChange={(match) => change({ ...facet, matchesAll: match === "all" })}
            options={[
              { key: "any", label: t("cardFilters.match.any") },
              { key: "all", label: t("cardFilters.match.all") },
            ]}
          />
        )}
      </div>
    );
  }

  if (facet.kind === "range") {
    return (
      <CardRangeFilter
        label={field.label}
        inputType={field.type === "date" ? "date" : "number"}
        min={facet.min}
        max={facet.max}
        onChange={(range) => change({ kind: "range", ...range })}
      />
    );
  }

  if (facet.kind === "yesNo") {
    return (
      <CardFilterRadioGroup
        legend={field.label}
        hidesLegend
        name={field.field}
        value={facet.value ?? "any"}
        onChange={(value) => change({ kind: "yesNo", value: value === "any" ? null : value })}
        options={[
          { key: "any", label: t("cardFilters.yesNo.any") },
          { key: "true", label: t("cardFilters.yesNo.yes") },
          { key: "false", label: t("cardFilters.yesNo.no") },
        ]}
      />
    );
  }

  return (
    <CardTextFilter
      label={field.label}
      value={facet.text}
      onChange={(text) => change({ kind: "text", text })}
    />
  );
}
