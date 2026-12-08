import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import { PillButton } from "@/components/ui/pill-button";
import { FilterChip } from "@/features/collections/components/filter-chip";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { CardQuickFiltersProps } from "@/lib/interfaces/collections";

export function CardQuickFilters({ filters, onChange, activeFilterCount, onClear }: CardQuickFiltersProps) {
  const { t } = useTranslation();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityLabel={t("collection.quickFilters")}
      style={{ marginHorizontal: -SCREEN_GUTTER, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, gap: SPACING.sm, alignItems: "center" }}
    >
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
      <FilterChip
        label={t("collection.filters.needsReview")}
        selected={filters.needsAttention}
        onPress={() => onChange({ ...filters, needsAttention: !filters.needsAttention })}
      />
      {activeFilterCount > 0 ? (
        <PillButton icon="close" label={t("collection.clearFilters", { count: activeFilterCount })} onPress={onClear} />
      ) : null}
    </ScrollView>
  );
}
