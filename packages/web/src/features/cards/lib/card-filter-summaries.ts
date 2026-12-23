import { CARD_FILTER_PANEL_SUMMARY_MAX_VALUES } from "@/lib/constants/cards";
import type { CardFieldFacetValue, FieldMeta } from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function summarizeFilterValues(labels: string[], t: TFunction<"cards">): string | null {
  if (labels.length === 0) return null;
  const shown = labels.slice(0, CARD_FILTER_PANEL_SUMMARY_MAX_VALUES).join(", ");
  const hiddenCount = labels.length - CARD_FILTER_PANEL_SUMMARY_MAX_VALUES;
  return hiddenCount > 0 ? t("cardFilters.summary.more", { values: shown, count: hiddenCount }) : shown;
}

export function summarizeFilterRange(min: string | null, max: string | null, t: TFunction<"cards">): string | null {
  if (min !== null && max !== null) return t("cardFilters.summary.between", { min, max });
  if (min !== null) return t("cardFilters.summary.atLeast", { min });
  if (max !== null) return t("cardFilters.summary.atMost", { max });
  return null;
}

export function summarizeCardFieldFacet(
  field: FieldMeta,
  facet: CardFieldFacetValue,
  t: TFunction<"cards">,
): string | null {
  if (facet.kind === "options") {
    const labels = facet.values.map(
      (value) => field.options?.find((option) => option.value === value)?.label ?? value,
    );
    const summary = summarizeFilterValues(labels, t);
    return summary && facet.matchesAll ? t("cardFilters.summary.allOf", { values: summary }) : summary;
  }
  if (facet.kind === "range") return summarizeFilterRange(facet.min, facet.max, t);
  if (facet.kind === "yesNo") {
    if (facet.value === null) return null;
    return facet.value === "true" ? t("cardFilters.yesNo.yes") : t("cardFilters.yesNo.no");
  }
  const text = facet.text.trim();
  return text === "" ? null : t("cardFilters.summary.contains", { text });
}
