import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import { FilterChip } from "@/features/collections/components/filter-chip";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { CHIP_TOUCH_TARGET_PADDING } from "@/lib/constants/ui";
import type { BusinessStatusFilterProps } from "@/lib/interfaces/business";

export function BusinessStatusFilter<T extends string>({
  statuses,
  value,
  onChange,
  labelOf,
  title,
  extraFilters = [],
}: BusinessStatusFilterProps<T>) {
  const { t } = useTranslation();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityLabel={title ?? t("business.filters.status")}
      style={{ marginHorizontal: -SCREEN_GUTTER, marginVertical: -CHIP_TOUCH_TARGET_PADDING, flexGrow: 0 }}
      contentContainerStyle={{
        paddingHorizontal: SCREEN_GUTTER,
        paddingVertical: CHIP_TOUCH_TARGET_PADDING,
        gap: SPACING.sm,
        alignItems: "center",
      }}
    >
      {extraFilters.map((filter) => (
        <FilterChip key={filter.key} label={filter.label} selected={filter.isSelected} onPress={filter.onToggle} />
      ))}
      {statuses.map((status) => (
        <FilterChip
          key={status}
          label={labelOf(status)}
          selected={status === value}
          onPress={() => onChange(status === value ? null : status)}
        />
      ))}
    </ScrollView>
  );
}
