import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import { PillButton } from "@/components/ui/pill-button";
import { OptionSheet } from "@/components/ui/option-sheet";
import { FilterChip } from "@/features/collections/components/filter-chip";
import { isPlayedConditionsFilter, PLAYED_CARD_CONDITIONS } from "@magic-vault/shared";
import { QUICK_FILTER_PICKER_MIN_OPTIONS } from "@/lib/constants/collections";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { CardQuickFilterPicker, CardQuickFiltersProps } from "@/lib/interfaces/collections";

function toggled(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function CardQuickFilters({ filters, onChange, activeFilterCount, onClear, breakdown, offersNeedsReview = true, leadingChips }: CardQuickFiltersProps) {
  const { t } = useTranslation();
  const [openPicker, setOpenPicker] = useState<CardQuickFilterPicker | null>(null);
  const showsPlayed = isPlayedConditionsFilter(filters.conditions);
  const hasBothFinishes = !breakdown || breakdown.foilCount > 0 === breakdown.nonFoilCount > 0;
  const hasPlayedCards =
    !breakdown?.conditions.length ||
    breakdown.conditions.some(({ key, count }) => count > 0 && PLAYED_CARD_CONDITIONS.some((played) => played === key));
  const setOptions = (breakdown?.sets ?? [])
    .filter(({ code }) => !!code)
    .map(({ code, name, count }) => ({
      value: code,
      label: name || code.toUpperCase(),
      badge: t("collection.cardsCount", { count }),
    }));
  const rarityOptions = (breakdown?.rarities ?? []).map(({ key, label, count }) => ({
    value: key,
    label,
    badge: t("collection.cardsCount", { count }),
  }));
  const pickerLabel = (selected: string[], options: { value: string; label: string }[], title: string) =>
    selected.length === 0
      ? title
      : selected.length === 1
        ? (options.find((option) => option.value === selected[0])?.label ?? selected[0])
        : t("collection.filters.pickerSelected", { label: title, count: selected.length });
  const setLabel = pickerLabel(filters.sets, setOptions, t("collection.filters.set"));
  const rarityLabel = pickerLabel(filters.rarities, rarityOptions, t("collection.filters.rarity"));
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        accessibilityLabel={t("collection.quickFilters")}
        style={{ marginHorizontal: -SCREEN_GUTTER, flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, gap: SPACING.sm, alignItems: "center" }}
      >
        {leadingChips}
        {offersNeedsReview || filters.needsAttention ? (
          <FilterChip
            label={t("collection.filters.needsReview")}
            selected={filters.needsAttention}
            onPress={() => onChange({ ...filters, needsAttention: !filters.needsAttention })}
          />
        ) : null}
        {hasBothFinishes || filters.finish !== "all" ? (
          <>
            <FilterChip
              label={t("collection.filters.finishes.foil")}
              selected={filters.finish === "foil"}
              onPress={() => onChange({ ...filters, finish: filters.finish === "foil" ? "all" : "foil" })}
            />
            <FilterChip
              label={t("collection.filters.finishes.nonfoil")}
              selected={filters.finish === "nonfoil"}
              onPress={() => onChange({ ...filters, finish: filters.finish === "nonfoil" ? "all" : "nonfoil" })}
            />
          </>
        ) : null}
        {hasPlayedCards || showsPlayed ? (
          <FilterChip
            label={t("collection.filters.played")}
            accessibilityLabel={t("collection.filters.playedDescription")}
            selected={showsPlayed}
            onPress={() => onChange({ ...filters, conditions: showsPlayed ? [] : [...PLAYED_CARD_CONDITIONS] })}
          />
        ) : null}
        {setOptions.length >= QUICK_FILTER_PICKER_MIN_OPTIONS || filters.sets.length > 0 ? (
          <FilterChip
            label={setLabel}
            accessibilityLabel={t("collection.filters.pickerA11y", { label: setLabel, title: t("collection.filters.sets") })}
            selectionRole="button"
            selected={filters.sets.length > 0}
            onPress={() => setOpenPicker("sets")}
          />
        ) : null}
        {rarityOptions.length >= QUICK_FILTER_PICKER_MIN_OPTIONS || filters.rarities.length > 0 ? (
          <FilterChip
            label={rarityLabel}
            accessibilityLabel={t("collection.filters.pickerA11y", { label: rarityLabel, title: t("collection.filters.rarity") })}
            selectionRole="button"
            selected={filters.rarities.length > 0}
            onPress={() => setOpenPicker("rarities")}
          />
        ) : null}
        {activeFilterCount > 0 ? (
          <PillButton icon="close" label={t("collection.clearFilters", { count: activeFilterCount })} onPress={onClear} />
        ) : null}
      </ScrollView>
      <OptionSheet
        visible={openPicker !== null}
        title={openPicker === "rarities" ? t("collection.filters.rarity") : t("collection.filters.sets")}
        options={openPicker === "rarities" ? rarityOptions : setOptions}
        selected={openPicker === "rarities" ? filters.rarities : filters.sets}
        searchPlaceholder={openPicker === "sets" ? t("collection.filters.findSet") : undefined}
        emptyMessage={openPicker === "sets" ? t("collection.filters.noSetMatches") : undefined}
        onSelect={(value) =>
          onChange(
            openPicker === "rarities"
              ? { ...filters, rarities: toggled(filters.rarities, value) }
              : { ...filters, sets: toggled(filters.sets, value) },
          )
        }
        onClose={() => setOpenPicker(null)}
      />
    </>
  );
}
