import { AppliedCardFilters } from "@/features/cards/components/applied-card-filters";
import { CardSortSelect } from "@/features/cards/components/card-sort-select";
import type { CardResultsHeaderProps } from "@/lib/interfaces/cards";

export function CardResultsHeader({
  sortKey,
  onSortChange,
  sortableFields,
  defaultSortLabel,
  scanTimeline,
  ...panelProps
}: CardResultsHeaderProps) {
  const showsSort = (scanTimeline ?? "off") === "off";

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <AppliedCardFilters {...panelProps} />
      {showsSort && (
        <div className="ml-auto">
          <CardSortSelect
            sortKey={sortKey}
            onSortChange={onSortChange}
            sortableFields={sortableFields}
            defaultSortLabel={defaultSortLabel}
          />
        </div>
      )}
    </div>
  );
}
