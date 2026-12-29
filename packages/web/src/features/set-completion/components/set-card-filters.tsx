import { CardFilterFields } from "@/features/cards/components/card-filter-fields";
import { CardFilterPanel } from "@/features/cards/components/card-filter-panel";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { SetCardOwnershipFilter } from "@/features/set-completion/components/set-card-ownership-filter";
import { SetCompletionFilterButton } from "@/features/set-completion/components/set-completion-filter-button";
import type { SetCardFiltersProps } from "@/lib/interfaces/set-completion";

export function SetCardFilters({
  panelProps,
  activeFilterCount,
  copiesPerCard,
  ownership,
  onOwnershipChange,
  onClear,
}: SetCardFiltersProps) {
  const showsAdvancedFilters = useFeatureFlag("advancedCardFilters");
  const { filterableFields, ...basicFilterProps } = panelProps;

  return (
    <SetCompletionFilterButton activeFilterCount={activeFilterCount} onClear={onClear}>
      <SetCardOwnershipFilter copiesPerCard={copiesPerCard} ownership={ownership} onOwnershipChange={onOwnershipChange} />
      {showsAdvancedFilters ? (
        <CardFilterPanel {...basicFilterProps} filterableFields={filterableFields} />
      ) : (
        <CardFilterFields {...basicFilterProps} activeFilterCount={0} />
      )}
    </SetCompletionFilterButton>
  );
}
