import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import * as Crypto from "expo-crypto";
import { useQuery } from "@tanstack/react-query";
import {
  CARD_COLOR_MATCHES,
  CARD_CONDITIONS,
  countActiveAdvancedCardFilters,
  DEFAULT_CARD_COLOR_MATCH,
  hasActiveAdvancedCardFilters,
  EMPTY_CARD_FILTERS,
  type BinCondition,
  isCardCondition,
  LANGUAGE_LABELS,
  PRICE_SOURCE_FIELDS,
  PUBLIC_CARD_FINISHES,
  EXPORT_STATUS_FILTERS,
  LISTING_READINESS_FILTERS,
  MARKETPLACE_LISTING_STATES,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { Sheet } from "@/components/ui/sheet";
import { CardPriceRangeFields } from "@/features/collections/components/card-price-range-fields";
import { usePricing } from "@/hooks/use-pricing";
import { useActiveOrgId } from "@/hooks/use-org";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useMarketplaceListingsEnabled, useReleasedMarketplaces } from "@/features/business/api/use-marketplace-listings-enabled";
import { FilterChip } from "@/features/collections/components/filter-chip";
import { CardPropertyFiltersSection } from "@/features/collections/components/card-property-filters-section";
import { ConditionSheet } from "@/features/rules/components/condition-sheet";
import { defaultValueFor, sortFields } from "@/features/rules/lib/rules";
import {
  CARD_SIZES,
  CARD_VIEW_MODES,
  MIN_MATCH_PERCENT_FILTER_OPTIONS,
  COLLECTION_SCAN_TIMELINE_OPTIONS,
  SET_FILTER_CHIPS_MAX,
  SET_FILTER_SEARCH_MIN_COUNT,
} from "@/lib/constants/collections";
import { SPACING } from "@/lib/constants/theme";
import type { CardPropertyFilterEdit, CardViewOptionsSheetProps } from "@/lib/interfaces/collections";

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function CardViewOptionsSheet({
  visible,
  viewMode,
  onViewModeChange,
  grouped,
  onGroupedChange,
  scanTimeline,
  onScanTimelineChange,
  sortOptions = [],
  thenSortOptions = [],
  onSortChange,
  filters,
  filterableFields = [],
  showsAdvancedFilters = false,
  breakdown,
  binCount,
  openBuyGuid,
  cardSize,
  onCardSizeChange,
  title,
  onReset,
  children,
  onChange,
  onClose,
}: CardViewOptionsSheetProps) {
  const { t } = useTranslation();
  const offersExportFilter =
    useQuery(billingQueryOptions(useActiveOrgId())).data?.featureFlags?.exportedCardsFilter === true;
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const releasedMarketplaces = useReleasedMarketplaces();
  const scanTimelineIsOn = !!scanTimeline && scanTimeline !== "off";
  const bins = Array.from({ length: binCount ?? 0 }, (_, i) => i + 1);
  const pricing = usePricing();
  const [setQuery, setSetQuery] = useState("");
  const [propertyFilterEdit, setPropertyFilterEdit] = useState<CardPropertyFilterEdit | null>(null);
  const fieldConditions = filters.fieldConditions ?? [];
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(() => hasActiveAdvancedCardFilters(filters));
  const activeAdvancedCount = countActiveAdvancedCardFilters(filters);
  const showsPropertyFilters = showsAdvancedFilters && filterableFields.length > 0;
  const startPropertyFilter = () => {
    const firstField = sortFields(filterableFields)[0];
    const operator = firstField?.operators[0]?.value ?? "equals";
    setPropertyFilterEdit({
      isNew: true,
      condition: {
        id: Crypto.randomUUID(),
        field: firstField?.field ?? "",
        operator,
        value: defaultValueFor(firstField, operator),
      },
    });
  };
  const savePropertyFilter = (condition: BinCondition) => {
    const isExisting = fieldConditions.some((item) => item.id === condition.id);
    onChange({
      ...filters,
      fieldConditions: isExisting
        ? fieldConditions.map((item) => (item.id === condition.id ? condition : item))
        : [...fieldConditions, condition],
    });
    setPropertyFilterEdit(null);
  };
  const removePropertyFilter = (conditionId: string) => {
    onChange({ ...filters, fieldConditions: fieldConditions.filter((item) => item.id !== conditionId) });
    setPropertyFilterEdit(null);
  };
  const withCount = (label: string, count: number | undefined) =>
    count === undefined ? label : t("collection.filters.optionWithCount", { label, count });
  const conditionOptions = [...(breakdown?.conditions ?? [])].sort(
    (left, right) =>
      CARD_CONDITIONS.indexOf(left.key as (typeof CARD_CONDITIONS)[number]) -
      CARD_CONDITIONS.indexOf(right.key as (typeof CARD_CONDITIONS)[number]),
  );
  const finishCounts = { all: undefined, foil: breakdown?.foilCount, nonfoil: breakdown?.nonFoilCount };
  const normalizedSetQuery = setQuery.trim().toLowerCase();
  const setOptions = (breakdown?.sets ?? []).filter(({ code }) => !!code);
  const matchingSets = setOptions.filter(
    ({ code, name }) =>
      filters.sets.includes(code) ||
      !normalizedSetQuery ||
      (name || code).toLowerCase().includes(normalizedSetQuery) ||
      code.toLowerCase().includes(normalizedSetQuery),
  );
  const shownSets = [
    ...matchingSets.filter(({ code }) => filters.sets.includes(code)),
    ...matchingSets.filter(({ code }) => !filters.sets.includes(code)),
  ].slice(0, Math.max(SET_FILTER_CHIPS_MAX, filters.sets.length));

  const section = (title: string, children: ReactNode) => (
    <View style={{ gap: SPACING.sm }}>
      <AppText size="sm" weight="semibold">
        {title}
      </AppText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>{children}</View>
    </View>
  );

  const colorsFilter =
    breakdown && breakdown.colors.length > 0
      ? section(
          t("collection.filters.colors"),
          breakdown.colors.map((color) => (
            <FilterChip
              key={color.key}
              label={color.label}
              swatch={color.color}
              selected={filters.colors.includes(color.key)}
              onPress={() => onChange({ ...filters, colors: toggle(filters.colors, color.key) })}
            />
          )),
        )
      : null;
  const colorMatchFilter =
    showsAdvancedFilters && filters.colors.length > 0 ? (
      <View style={{ gap: SPACING.sm }}>
        {section(
          t("collection.filters.colorMatch.label"),
          CARD_COLOR_MATCHES.map((match) => (
            <FilterChip
              key={match}
              label={t(`collection.filters.colorMatch.options.${match}`)}
              selectionRole="radio"
              selected={(filters.colorMatch ?? DEFAULT_CARD_COLOR_MATCH) === match}
              onPress={() => onChange({ ...filters, colorMatch: match })}
            />
          )),
        )}
        <AppText size="sm" tone="secondary">
          {t(`collection.filters.colorMatch.hints.${filters.colorMatch ?? DEFAULT_CARD_COLOR_MATCH}`)}
        </AppText>
      </View>
    ) : null;
  const propertyFilters =
    showsPropertyFilters ? (
      <CardPropertyFiltersSection
        conditions={fieldConditions}
        filterableFields={filterableFields}
        onAdd={startPropertyFilter}
        onEdit={(condition) => setPropertyFilterEdit({ condition, isNew: false })}
      />
    ) : null;
  const rarityFilter =
    breakdown && breakdown.rarities.length > 0
      ? section(
          t("collection.filters.rarity"),
          breakdown.rarities.map((rarity) => (
            <FilterChip
              key={rarity.key}
              label={rarity.label}
              swatch={rarity.color}
              selected={filters.rarities.includes(rarity.key)}
              onPress={() => onChange({ ...filters, rarities: toggle(filters.rarities, rarity.key) })}
            />
          )),
        )
      : null;
  const foilTypeFilter =
    breakdown && breakdown.foilTypes.length > 0
      ? section(
          t("collection.filters.foil"),
          breakdown.foilTypes.map((foil) => (
            <FilterChip
              key={foil.key}
              label={foil.label}
              selected={filters.foilTypes.includes(foil.key)}
              onPress={() => onChange({ ...filters, foilTypes: toggle(filters.foilTypes, foil.key) })}
            />
          )),
        )
      : null;
  const finishFilter =
    breakdown
      ? section(
          t("collection.filters.finish"),
          PUBLIC_CARD_FINISHES.map((finish) => (
            <FilterChip
              key={finish}
              label={withCount(t(`collection.filters.finishes.${finish}`), finishCounts[finish])}
              selectionRole="radio"
              selected={filters.finish === finish}
              onPress={() => onChange({ ...filters, finish })}
            />
          )),
        )
      : null;
  const conditionFilter =
    conditionOptions.length > 0
      ? section(
          t("collection.filters.condition"),
          conditionOptions.map(({ key, count }) => (
            <FilterChip
              key={key}
              label={withCount(isCardCondition(key) ? t(`cardDetail.conditions.${key}`) : key, count)}
              selected={filters.conditions.includes(key)}
              onPress={() => onChange({ ...filters, conditions: toggle(filters.conditions, key) })}
            />
          )),
        )
      : null;
  const languageFilter =
    breakdown && (breakdown.languages.length > 1 || filters.languages.length > 0)
      ? section(
          t("collection.filters.language"),
          breakdown.languages.map(({ key, count }) => (
            <FilterChip
              key={key}
              label={withCount(LANGUAGE_LABELS[key] ?? key, count)}
              selected={filters.languages.includes(key)}
              onPress={() => onChange({ ...filters, languages: toggle(filters.languages, key) })}
            />
          )),
        )
      : null;
  const priceFilter =
    breakdown ? (
      <View style={{ gap: SPACING.sm }}>
        <AppText size="sm" weight="semibold">
          {t("collection.filters.price", { currency: PRICE_SOURCE_FIELDS[pricing.source].currency })}
        </AppText>
        <CardPriceRangeFields
          minPrice={filters.minPrice}
          maxPrice={filters.maxPrice}
          onChange={(range) => onChange({ ...filters, ...range })}
        />
      </View>
    ) : null;
  const setFilter =
    setOptions.length > 0 ? (
      <View style={{ gap: SPACING.sm }}>
        <AppText size="sm" weight="semibold">
          {t("collection.filters.sets")}
        </AppText>
        {setOptions.length > SET_FILTER_SEARCH_MIN_COUNT ? (
          <SearchInput
            value={setQuery}
            onChangeText={setSetQuery}
            placeholder={t("collection.filters.findSet")}
            accessibilityLabel={t("collection.filters.findSet")}
          />
        ) : null}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
          {shownSets.map(({ code, name, count }) => (
            <FilterChip
              key={code}
              label={withCount(name || code, count)}
              selected={filters.sets.includes(code)}
              onPress={() => onChange({ ...filters, sets: toggle(filters.sets, code) })}
            />
          ))}
        </View>
        {matchingSets.length > shownSets.length ? (
          <AppText size="sm" tone="secondary">
            {t("collection.filters.setsShown", { shown: shownSets.length, count: matchingSets.length })}
          </AppText>
        ) : matchingSets.length === 0 ? (
          <AppText size="sm" tone="secondary">
            {t("collection.filters.noSetMatches")}
          </AppText>
        ) : null}
      </View>
    ) : null;
  const binFilter =
    binCount == null
      ? null
      : section(
        t("collection.filters.bin"),
        [
          ...bins.map((bin) => (
            <FilterChip
              key={bin}
              label={String(bin)}
              selected={filters.bins.includes(bin)}
              onPress={() => onChange({ ...filters, bins: toggle<number | null>(filters.bins, bin) })}
            />
          )),
          <FilterChip
            key="none"
            label={t("collection.filters.noBin")}
            selected={filters.bins.includes(null)}
            onPress={() => onChange({ ...filters, bins: toggle<number | null>(filters.bins, null) })}
          />,
        ],
      )
    ;
  const minMatchFilter =
    section(
      t("collection.filters.minMatch"),
      MIN_MATCH_PERCENT_FILTER_OPTIONS.map((percent) => (
        <FilterChip
          key={percent}
          label={percent === 0 ? t("collection.filters.minMatchAny") : t("collection.filters.minMatchValue", { percent })}
          selectionRole="radio"
          selected={filters.minMatchPercent === percent}
          onPress={() => onChange({ ...filters, minMatchPercent: percent })}
        />
      )),
    );
  const buyFilter =
    openBuyGuid || filters.intakeLotGuid
      ? section(t("collection.filters.buy"), [
          <FilterChip
            key="buy"
            label={t("collection.filters.onlyThisBuy")}
            selected={!!filters.intakeLotGuid}
            onPress={() =>
              onChange({ ...filters, intakeLotGuid: filters.intakeLotGuid ? null : (openBuyGuid ?? null) })
            }
          />,
        ])
      : null;
  const statusFilter =
    section(t("collection.filters.status"), [
      <FilterChip
        key="review"
        label={t("collection.filters.needsReview")}
        selected={filters.needsAttention}
        onPress={() => onChange({ ...filters, needsAttention: !filters.needsAttention })}
      />,
    ]);
  const exportStatusFilter =
    offersExportFilter || filters.exportStatus
      ? section(
          t("collection.filters.exportStatus.heading"),
          EXPORT_STATUS_FILTERS.map((option) => (
            <FilterChip
              key={option}
              label={t(`collection.filters.exportStatus.${option}`)}
              selected={filters.exportStatus === option}
              onPress={() => onChange({ ...filters, exportStatus: filters.exportStatus === option ? null : option })}
            />
          )),
        )
      : null;
  const listingFilter =
    canListOnMarketplaces || filters.listingReadiness
      ? section(
          t("collection.filters.listing"),
          LISTING_READINESS_FILTERS.map((option) => (
            <FilterChip
              key={option}
              label={t(`collection.filters.listingReadiness.${option}`)}
              selected={filters.listingReadiness === option}
              onPress={() =>
                onChange({ ...filters, listingReadiness: filters.listingReadiness === option ? null : option })
              }
            />
          )),
        )
      : null;
  const marketplaceFilters =
    canListOnMarketplaces || filters.marketplaceListing
      ? releasedMarketplaces.map((marketplace) => (
          <View key={marketplace.key}>
          {section(
            marketplace.name,
            MARKETPLACE_LISTING_STATES.map((option) => {
              const isSelected =
                filters.marketplaceListing?.marketplace === marketplace.key &&
                filters.marketplaceListing.state === option;
              return (
                <FilterChip
                  key={option}
                  label={t(`collection.filters.marketplaceListing.${option}`)}
                  selected={isSelected}
                  onPress={() =>
                    onChange({
                      ...filters,
                      marketplaceListing: isSelected ? null : { marketplace: marketplace.key, state: option },
                    })
                  }
                />
              );
            }),
          )}
          </View>
        ))
      : null;

  return (
    <>
    <Sheet
      visible={visible && !propertyFilterEdit}
      onClose={onClose}
      title={title ?? t("collection.viewOptions")}
      contentContainerStyle={{ gap: SPACING.xl }}
      footer={
        <Button variant="secondary" label={t("collection.filters.reset")} onPress={onReset ?? (() => onChange(EMPTY_CARD_FILTERS))} />
      }
    >
      {children}
      {onViewModeChange
        ? section(
            t("collection.layout"),
            CARD_VIEW_MODES.map((mode) => (
              <FilterChip
                key={mode}
                label={t(`collection.viewModes.${mode}`)}
                selected={viewMode === mode}
                onPress={() => onViewModeChange(mode)}
              />
            )),
          )
        : null}
      {onCardSizeChange
        ? section(
            t("collection.cardSize.title"),
            CARD_SIZES.map((size) => (
              <FilterChip
                key={size}
                label={t(`collection.cardSize.${size}`)}
                selectionRole="radio"
                selected={cardSize === size}
                onPress={() => onCardSizeChange(size)}
              />
            )),
          )
        : null}
      {onScanTimelineChange
        ? section(
            t("collection.scanTimeline"),
            COLLECTION_SCAN_TIMELINE_OPTIONS.map((option) => (
              <FilterChip
                key={option}
                label={t(`collection.scanTimelineOptions.${option}`)}
                selected={(scanTimeline ?? "off") === option}
                onPress={() => onScanTimelineChange(option)}
              />
            )),
          )
        : null}
      {onGroupedChange && !scanTimelineIsOn
        ? section(t("collection.display"), [
            <FilterChip
              key="grouped"
              label={t("collection.groupDuplicates")}
              selected={!!grouped}
              onPress={() => onGroupedChange(!grouped)}
            />,
          ])
        : null}
      {scanTimelineIsOn ? (
        <View style={{ gap: SPACING.sm }}>
          <AppText size="sm" weight="semibold">
            {t("collection.sort.title")}
          </AppText>
          <AppText size="sm" tone="secondary">
            {t("collection.scanTimelineSortNote")}
          </AppText>
        </View>
      ) : sortOptions.length > 0 ? (
        section(
          t("collection.sort.title"),
          sortOptions.map((option) => (
            <FilterChip
              key={option.key}
              label={option.label}
              selected={option.selected}
              onPress={() => onSortChange?.(option.sortKeyOnPress)}
            />
          )),
        )
      ) : null}
      {!scanTimelineIsOn && thenSortOptions.length > 0
        ? section(
            t("collection.sort.thenBy"),
            thenSortOptions.map((option) => (
              <FilterChip
                key={option.key}
                label={option.label}
                selected={option.selected}
                onPress={() => onSortChange?.(option.sortKeyOnPress)}
              />
            )),
          )
        : null}
      {showsAdvancedFilters ? (
        <>
          {colorsFilter}
          {rarityFilter}
          {finishFilter}
          {priceFilter}
          {setFilter}
          <View style={{ alignSelf: "stretch" }}>
            <Button
              variant="secondary"
              icon={isAdvancedOpen ? "collapse" : "expand"}
              label={
                activeAdvancedCount > 0
                  ? t("collection.filters.advanced.toggleWithCount", { count: activeAdvancedCount })
                  : t("collection.filters.advanced.toggle")
              }
              accessibilityHint={t(isAdvancedOpen ? "collection.filters.advanced.hideHint" : "collection.filters.advanced.showHint")}
              onPress={() => setIsAdvancedOpen((open) => !open)}
            />
          </View>
          {isAdvancedOpen ? (
            <View style={{ gap: SPACING.xl }}>
              {colorMatchFilter}
              {propertyFilters}
              {foilTypeFilter}
              {conditionFilter}
              {languageFilter}
              {binFilter}
              {minMatchFilter}
              {buyFilter}
              {statusFilter}
              {exportStatusFilter}
              {listingFilter}
              {marketplaceFilters}
            </View>
          ) : null}
        </>
      ) : (
        <>
          {colorsFilter}
          {colorMatchFilter}
          {propertyFilters}
          {rarityFilter}
          {foilTypeFilter}
          {finishFilter}
          {conditionFilter}
          {languageFilter}
          {priceFilter}
          {setFilter}
          {binFilter}
          {minMatchFilter}
          {buyFilter}
          {statusFilter}
          {exportStatusFilter}
          {listingFilter}
          {marketplaceFilters}
        </>
      )}
    </Sheet>
    <ConditionSheet
      condition={visible ? (propertyFilterEdit?.condition ?? null) : null}
      isNew={propertyFilterEdit?.isNew ?? false}
      fieldDefinitions={filterableFields}
      freeformOptions={false}
      usesBuilder
      onSave={savePropertyFilter}
      onRemove={
        propertyFilterEdit && !propertyFilterEdit.isNew
          ? () => removePropertyFilter(propertyFilterEdit.condition.id)
          : undefined
      }
      onClose={() => setPropertyFilterEdit(null)}
    />
    </>
  );
}
