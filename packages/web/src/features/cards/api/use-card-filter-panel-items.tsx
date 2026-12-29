import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { CardFilterCheckboxGroup, CardFilterRadioGroup } from "@/components/card-filter-groups";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  useMarketplaceListingsEnabled,
  useReleasedMarketplaces,
} from "@/features/business/api/use-marketplace-listings-enabled";
import { CardFieldFacetFilter } from "@/features/cards/components/card-field-facet-filter";
import { CardRangeFilter } from "@/features/cards/components/card-range-filter";
import {
  summarizeCardFieldFacet,
  summarizeFilterRange,
  summarizeFilterValues,
} from "@/features/cards/lib/card-filter-summaries";
import { parsePriceInput } from "@/features/public-cards/lib/public-card-filters";
import { usePriceSource } from "@/hooks/use-price-source";
import { PUBLIC_CARD_FILTER_SEARCHABLE_MIN_OPTIONS } from "@/lib/constants/public-cards";
import type { CardFilterPanelItem, CardFilterPanelProps } from "@/lib/interfaces/cards";
import {
  CARD_COLOR_MATCHES,
  CARD_CONDITIONS,
  cardFieldFacetFields,
  DEFAULT_CARD_COLOR_MATCH,
  isCardCondition,
  LANGUAGE_LABELS,
  EXPORT_STATUS_FILTERS,
  LISTING_READINESS_FILTERS,
  MARKETPLACE_LISTING_STATES,
  PRICE_SOURCE_FIELDS,
  readCardFieldFacet,
  type CardColorMatch,
  type CardFilters,
  type ExportStatusFilter,
  type ListingReadinessFilter,
  type MarketplaceListingState,
  type PublicCardFinish,
} from "@magic-vault/shared";
import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";

export function useCardFilterPanelItems({
  activeFilters,
  onFiltersChange,
  availableRarities,
  availableColors,
  availableFoilTypes,
  filterFacets,
  binCount,
  openBuyGuid,
  filterableFields,
}: CardFilterPanelProps): CardFilterPanelItem[] {
  const { t } = useTranslation("cards");
  const { source } = usePriceSource();
  const offersExportFilter = useFeatureFlag("exportedCardsFilter");
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const releasedMarketplaces = useReleasedMarketplaces();
  const minMatchLabelId = useId();
  const facetFields = useMemo(() => cardFieldFacetFields(filterableFields ?? []), [filterableFields]);
  const update = (patch: Partial<CardFilters>) => onFiltersChange({ ...activeFilters, ...patch });
  const fieldConditions = activeFilters.fieldConditions ?? [];
  const items: CardFilterPanelItem[] = [];

  if (availableColors.length > 0 || activeFilters.colors.length > 0) {
    const colorMatch = activeFilters.colorMatch ?? DEFAULT_CARD_COLOR_MATCH;
    const colorLabels = summarizeFilterValues(
      activeFilters.colors.map((key) => availableColors.find((color) => color.key === key)?.label ?? key),
      t,
    );
    items.push({
      key: "color",
      group: "card",
      label: t("publicBrowse.colorFilter"),
      summary:
        colorLabels && colorMatch !== DEFAULT_CARD_COLOR_MATCH
          ? t("cardFilters.summary.colorMatch", {
              match: t(`cardFilters.colorMatchShort.${colorMatch}`),
              values: colorLabels,
            })
          : colorLabels,
      clear: () => update({ colors: [], colorMatch: undefined }),
      renderContent: () => (
        <div className="flex flex-col gap-3">
          <CardFilterCheckboxGroup
            legend={t("publicBrowse.colorFilter")}
            hidesLegend
            options={availableColors.map(({ key, label, count }) => ({ key, label, count }))}
            selected={activeFilters.colors}
            onChange={(colors) => update({ colors })}
          />
          {activeFilters.colors.length > 0 && (
            <div className="flex flex-col gap-1">
              <CardFilterRadioGroup<CardColorMatch>
                legend={t("cardFilters.colorMatch.label")}
                name="color-match"
                value={colorMatch}
                onChange={(nextMatch) => update({ colorMatch: nextMatch })}
                options={CARD_COLOR_MATCHES.map((match) => ({
                  key: match,
                  label: t(`cardFilters.colorMatch.${match}`),
                }))}
              />
              <p className="text-xs text-foreground/70">{t(`cardFilters.colorMatchHints.${colorMatch}`)}</p>
            </div>
          )}
        </div>
      ),
    });
  }

  if (availableRarities.length > 0 || activeFilters.rarities.length > 0) {
    items.push({
      key: "rarity",
      group: "card",
      label: t("publicBrowse.rarityFilter"),
      summary: summarizeFilterValues(
        activeFilters.rarities.map((key) => availableRarities.find((rarity) => rarity.key === key)?.label ?? key),
        t,
      ),
      clear: () => update({ rarities: [] }),
      renderContent: () => (
        <CardFilterCheckboxGroup
          legend={t("publicBrowse.rarityFilter")}
          hidesLegend
          options={availableRarities.map(({ key, label, count }) => ({ key, label, count }))}
          selected={activeFilters.rarities}
          onChange={(rarities) => update({ rarities })}
        />
      ),
    });
  }

  if ((filterFacets?.sets.length ?? 0) > 0 || activeFilters.sets.length > 0) {
    const sets = (filterFacets?.sets ?? []).filter(({ code }) => !!code);
    items.push({
      key: "set",
      group: "card",
      label: t("publicBrowse.setFilter"),
      summary: summarizeFilterValues(
        activeFilters.sets.map((code) => sets.find((set) => set.code === code)?.name || code),
        t,
      ),
      clear: () => update({ sets: [] }),
      renderContent: () => (
        <CardFilterCheckboxGroup
          legend={t("publicBrowse.setFilter")}
          hidesLegend
          searchPlaceholder={sets.length > PUBLIC_CARD_FILTER_SEARCHABLE_MIN_OPTIONS ? t("publicBrowse.findSet") : undefined}
          options={sets.map(({ code, name, count }) => ({ key: code, label: name || code, count }))}
          selected={activeFilters.sets}
          onChange={(nextSets) => update({ sets: nextSets })}
        />
      ),
    });
  }

  for (const field of facetFields) {
    items.push({
      key: `field:${field.field}`,
      group: "card",
      label: field.label,
      summary: summarizeCardFieldFacet(field, readCardFieldFacet(fieldConditions, field), t),
      clear: () => update({ fieldConditions: fieldConditions.filter((condition) => condition.field !== field.field) }),
      renderContent: () => (
        <CardFieldFacetFilter
          field={field}
          conditions={fieldConditions}
          onConditionsChange={(nextConditions) => update({ fieldConditions: nextConditions })}
        />
      ),
    });
  }

  const priceLabel = t("cardFilterPopover.priceInCurrency", { currency: PRICE_SOURCE_FIELDS[source].currency });
  const minPriceText = activeFilters.minPrice === null ? null : String(activeFilters.minPrice);
  const maxPriceText = activeFilters.maxPrice === null ? null : String(activeFilters.maxPrice);
  items.push({
    key: "price",
    group: "copies",
    label: priceLabel,
    summary: summarizeFilterRange(minPriceText, maxPriceText, t),
    clear: () => update({ minPrice: null, maxPrice: null }),
    renderContent: () => (
      <CardRangeFilter
        label={priceLabel}
        inputType="number"
        min={minPriceText}
        max={maxPriceText}
        onChange={({ min, max }) =>
          update({ minPrice: parsePriceInput(min ?? ""), maxPrice: parsePriceInput(max ?? "") })
        }
      />
    ),
  });

  const finishOptions: { key: PublicCardFinish; label: string; count?: number }[] = [
    { key: "all", label: t("publicBrowse.finishAll") },
    { key: "nonfoil", label: t("publicBrowse.finishNonFoil"), count: filterFacets?.nonFoilCount },
    { key: "foil", label: t("publicBrowse.finishFoil"), count: filterFacets?.foilCount },
  ];
  items.push({
    key: "finish",
    group: "copies",
    label: t("publicBrowse.finishFilter"),
    summary:
      activeFilters.finish === "all"
        ? null
        : (finishOptions.find((option) => option.key === activeFilters.finish)?.label ?? null),
    clear: () => update({ finish: "all" }),
    renderContent: () => (
      <CardFilterRadioGroup
        legend={t("publicBrowse.finishFilter")}
        hidesLegend
        name="finish"
        value={activeFilters.finish}
        onChange={(finish) => update({ finish })}
        options={finishOptions}
      />
    ),
  });

  if (availableFoilTypes.length > 0 || activeFilters.foilTypes.length > 0) {
    items.push({
      key: "foilType",
      group: "copies",
      label: t("cardFilterPopover.foilType"),
      summary: summarizeFilterValues(
        activeFilters.foilTypes.map((key) => availableFoilTypes.find((foilType) => foilType.key === key)?.label ?? key),
        t,
      ),
      clear: () => update({ foilTypes: [] }),
      renderContent: () => (
        <CardFilterCheckboxGroup
          legend={t("cardFilterPopover.foilType")}
          hidesLegend
          options={availableFoilTypes.map(({ key, label }) => ({ key, label }))}
          selected={activeFilters.foilTypes}
          onChange={(foilTypes) => update({ foilTypes })}
        />
      ),
    });
  }

  const conditionLabel = (key: string) => (isCardCondition(key) ? t(`condition.names.${key}`) : key);
  if (filterFacets || activeFilters.conditions.length > 0) {
    const conditionOptions = [...(filterFacets?.conditions ?? [])]
      .sort(
        (left, right) =>
          CARD_CONDITIONS.indexOf(left.key as (typeof CARD_CONDITIONS)[number]) -
          CARD_CONDITIONS.indexOf(right.key as (typeof CARD_CONDITIONS)[number]),
      )
      .map(({ key, count }) => ({ key, label: conditionLabel(key), count }));
    items.push({
      key: "condition",
      group: "copies",
      label: t("condition.label"),
      summary: summarizeFilterValues(activeFilters.conditions.map(conditionLabel), t),
      clear: () => update({ conditions: [] }),
      renderContent: () => (
        <CardFilterCheckboxGroup
          legend={t("condition.label")}
          hidesLegend
          options={conditionOptions}
          selected={activeFilters.conditions}
          onChange={(conditions) => update({ conditions })}
        />
      ),
    });
  }

  if ((filterFacets?.languages.length ?? 0) > 1 || activeFilters.languages.length > 0) {
    items.push({
      key: "language",
      group: "copies",
      label: t("publicBrowse.languageFilter"),
      summary: summarizeFilterValues(activeFilters.languages.map((key) => LANGUAGE_LABELS[key] ?? key), t),
      clear: () => update({ languages: [] }),
      renderContent: () => (
        <CardFilterCheckboxGroup
          legend={t("publicBrowse.languageFilter")}
          hidesLegend
          options={(filterFacets?.languages ?? []).map(({ key, count }) => ({
            key,
            label: LANGUAGE_LABELS[key] ?? key,
            count,
          }))}
          selected={activeFilters.languages}
          onChange={(languages) => update({ languages })}
        />
      ),
    });
  }

  if (binCount !== undefined) {
    const binLabel = (bin: number | null) =>
      bin === null ? t("cardFilterPopover.unassigned") : t("scannedCardItem.bin", { number: bin });
    const toggleBin = (bin: number | null) =>
      update({
        bins: activeFilters.bins.includes(bin)
          ? activeFilters.bins.filter((selected) => selected !== bin)
          : [...activeFilters.bins, bin],
      });
    items.push({
      key: "bin",
      group: "copies",
      label: t("cardFilterPopover.bin"),
      summary: summarizeFilterValues(activeFilters.bins.map(binLabel), t),
      clear: () => update({ bins: [] }),
      renderContent: () => (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: binCount }, (_, index) => index + 1).map((bin) => (
              <Button
                key={bin}
                type="button"
                size="icon"
                variant={activeFilters.bins.includes(bin) ? "outline-selected" : "outline"}
                aria-pressed={activeFilters.bins.includes(bin)}
                aria-label={binLabel(bin)}
                onClick={() => toggleBin(bin)}
              >
                <span className="tabular-nums">{bin}</span>
              </Button>
            ))}
          </div>
          <Button
            type="button"
            variant={activeFilters.bins.includes(null) ? "outline-selected" : "outline"}
            aria-pressed={activeFilters.bins.includes(null)}
            className="self-start"
            onClick={() => toggleBin(null)}
          >
            {binLabel(null)}
          </Button>
        </div>
      ),
    });
  }

  items.push({
    key: "minMatch",
    group: "copies",
    label: t("cardFilters.minMatch"),
    summary:
      activeFilters.minMatchPercent > 0
        ? t("cardFilters.summary.minMatch", { percent: activeFilters.minMatchPercent })
        : null,
    clear: () => update({ minMatchPercent: 0 }),
    renderContent: () => (
      <div className="flex flex-col gap-2">
        <p className="flex items-center justify-between text-xs text-foreground/70">
          <span id={minMatchLabelId}>{t("cardFilters.minMatchHint")}</span>
          <span className="font-semibold tabular-nums text-foreground">{activeFilters.minMatchPercent}%</span>
        </p>
        <Slider
          aria-labelledby={minMatchLabelId}
          min={0}
          max={100}
          step={1}
          value={activeFilters.minMatchPercent}
          onValueChange={(minMatchPercent) => update({ minMatchPercent })}
        />
      </div>
    ),
  });

  const statusOptions = [
    { key: "needsAttention", label: t("cardFilterPopover.needsAttention"), isOn: activeFilters.needsAttention },
  ];
  items.push({
    key: "status",
    group: "copies",
    label: t("cardFilterPopover.status"),
    summary: summarizeFilterValues(
      statusOptions.filter((option) => option.isOn).map((option) => option.label),
      t,
    ),
    clear: () => update({ needsAttention: false }),
    renderContent: () => (
      <CardFilterCheckboxGroup
        legend={t("cardFilterPopover.status")}
        hidesLegend
        options={statusOptions.map(({ key, label }) => ({ key, label }))}
        selected={statusOptions.filter((option) => option.isOn).map((option) => option.key)}
        onChange={(selected) =>
          update({
            needsAttention: selected.includes("needsAttention"),
          })
        }
      />
    ),
  });

  if (offersExportFilter || activeFilters.exportStatus) {
    items.push({
      key: "exportStatus",
      group: "copies",
      label: t("exportStatus.heading"),
      summary: activeFilters.exportStatus ? t(`exportStatus.filters.${activeFilters.exportStatus}`) : null,
      clear: () => update({ exportStatus: null }),
      renderContent: () => (
        <CardFilterRadioGroup<ExportStatusFilter | "any">
          legend={t("exportStatus.heading")}
          hidesLegend
          name="export-status"
          value={activeFilters.exportStatus ?? "any"}
          onChange={(value) => update({ exportStatus: value === "any" ? null : value })}
          options={[
            { key: "any", label: t("cardFilters.anyValue") },
            ...EXPORT_STATUS_FILTERS.map((option) => ({
              key: option,
              label: t(`exportStatus.filters.${option}`),
            })),
          ]}
        />
      ),
    });
  }

  if (openBuyGuid || activeFilters.intakeLotGuid) {
    items.push({
      key: "buy",
      group: "selling",
      label: t("cardFilterPopover.buy"),
      summary: activeFilters.intakeLotGuid ? t("cardFilterPopover.onlyThisBuy") : null,
      clear: () => update({ intakeLotGuid: null }),
      renderContent: () => (
        <CardFilterCheckboxGroup
          legend={t("cardFilterPopover.buy")}
          hidesLegend
          options={[{ key: "onlyThisBuy", label: t("cardFilterPopover.onlyThisBuy") }]}
          selected={activeFilters.intakeLotGuid ? ["onlyThisBuy"] : []}
          onChange={(selected) => update({ intakeLotGuid: selected.length > 0 ? (openBuyGuid ?? null) : null })}
        />
      ),
    });
  }

  if (canListOnMarketplaces || activeFilters.listingReadiness) {
    items.push({
      key: "listing",
      group: "selling",
      label: t("listingReadiness.heading"),
      summary: activeFilters.listingReadiness
        ? t(`listingReadiness.filters.${activeFilters.listingReadiness}`)
        : null,
      clear: () => update({ listingReadiness: null }),
      renderContent: () => (
        <CardFilterRadioGroup<ListingReadinessFilter | "any">
          legend={t("listingReadiness.heading")}
          hidesLegend
          name="listing-readiness"
          value={activeFilters.listingReadiness ?? "any"}
          onChange={(value) => update({ listingReadiness: value === "any" ? null : value })}
          options={[
            { key: "any", label: t("cardFilters.anyValue") },
            ...LISTING_READINESS_FILTERS.map((option) => ({
              key: option,
              label: t(`listingReadiness.filters.${option}`),
            })),
          ]}
        />
      ),
    });
  }

  if (canListOnMarketplaces || activeFilters.marketplaceListing) {
    for (const marketplace of releasedMarketplaces) {
      const state =
        activeFilters.marketplaceListing?.marketplace === marketplace.key
          ? activeFilters.marketplaceListing.state
          : null;
      items.push({
        key: `marketplace:${marketplace.key}`,
        group: "selling",
        label: marketplace.name,
        summary: state ? t(`marketplaceListing.filters.${state}`) : null,
        clear: () => update({ marketplaceListing: null }),
        renderContent: () => (
          <CardFilterRadioGroup<MarketplaceListingState | "any">
            legend={marketplace.name}
            hidesLegend
            name={`marketplace-${marketplace.key}`}
            value={state ?? "any"}
            onChange={(value) =>
              update({
                marketplaceListing: value === "any" ? null : { marketplace: marketplace.key, state: value },
              })
            }
            options={[
              { key: "any", label: t("cardFilters.anyValue") },
              ...MARKETPLACE_LISTING_STATES.map((option) => ({
                key: option,
                label: t(`marketplaceListing.filters.${option}`),
              })),
            ]}
          />
        ),
      });
    }
  }

  return items;
}
