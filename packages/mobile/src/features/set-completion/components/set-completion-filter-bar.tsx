import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SearchInput } from "@/components/ui/search-input";
import { FilterChip } from "@/features/collections/components/filter-chip";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { SetCompletionFilterBarProps } from "@/lib/interfaces/set-completion";

export function SetCompletionFilterBar({
  search,
  searchLabel,
  onSearchChange,
  activeFilterCount,
  onOpenFilters,
  sort,
  playsetSize,
  goal,
  onGoalChange,
}: SetCompletionFilterBarProps) {
  const { t } = useTranslation();
  const [isPickingSort, setIsPickingSort] = useState(false);
  const sortLabel = sort.options.find(({ value }) => value === sort.value)?.label ?? sort.title;
  return (
    <View style={{ gap: SPACING.md, paddingHorizontal: SCREEN_GUTTER, paddingVertical: SPACING.sm }}>
      <SearchInput
        value={search}
        onChangeText={onSearchChange}
        placeholder={searchLabel}
        accessibilityLabel={searchLabel}
        onClear={() => onSearchChange("")}
        clearAccessibilityLabel={t("setCompletion.clearSearch")}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ gap: SPACING.sm }}
      >
        <FilterChip
          label={
            activeFilterCount > 0
              ? t("setCompletion.filtersWithCount", { count: activeFilterCount })
              : t("setCompletion.filters")
          }
          selectionRole="button"
          selected={activeFilterCount > 0}
          onPress={onOpenFilters}
        />
        {playsetSize ? (
          <FilterChip
            label={t("setCompletion.goal.playset", { size: playsetSize })}
            selected={goal === "playset"}
            onPress={() => onGoalChange(goal === "playset" ? "single" : "playset")}
          />
        ) : null}
        <FilterChip
          label={sortLabel}
          accessibilityLabel={`${sortLabel}, ${sort.title}`}
          selectionRole="button"
          selected={sort.value !== sort.defaultValue}
          onPress={() => setIsPickingSort(true)}
        />
      </ScrollView>
      <OptionSheet
        visible={isPickingSort}
        title={sort.title}
        options={sort.options}
        selected={[sort.value]}
        onSelect={(value) => {
          sort.onChange(value);
          setIsPickingSort(false);
        }}
        onClose={() => setIsPickingSort(false)}
      />
    </View>
  );
}
