import { Button } from "@/components/ui/button";
import { useCardFilterPanelItems } from "@/features/cards/api/use-card-filter-panel-items";
import { CardSortSelect } from "@/features/cards/components/card-sort-select";
import type { CardResultsHeaderProps } from "@/lib/interfaces/cards";
import { EMPTY_CARD_FILTERS } from "@magic-vault/shared";
import { IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CardResultsHeader({
  sortKey,
  onSortChange,
  sortableFields,
  defaultSortLabel,
  scanTimeline,
  ...panelProps
}: CardResultsHeaderProps) {
  const { t } = useTranslation("cards");
  const appliedItems = useCardFilterPanelItems(panelProps).filter((item) => item.summary !== null);
  const showsSort = (scanTimeline ?? "off") === "off";
  if (appliedItems.length === 0 && !showsSort) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {appliedItems.length > 0 && (
        <ul aria-label={t("cardFilters.applied")} className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {appliedItems.map((item) => (
            <li key={item.key} className="min-w-0">
              <Button
                type="button"
                variant="outline-selected"
                className="max-w-80"
                aria-label={t("cardFilters.removeApplied", { name: item.label, value: item.summary })}
                onClick={item.clear}
              >
                <span className="truncate">
                  {t("cardFilters.appliedValue", { name: item.label, value: item.summary })}
                </span>
                <IconX />
              </Button>
            </li>
          ))}
          <li>
            <Button
              type="button"
              variant="ghost"
              onClick={() => panelProps.onFiltersChange(EMPTY_CARD_FILTERS)}
            >
              {t("cardFilters.clearAll")}
            </Button>
          </li>
        </ul>
      )}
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
