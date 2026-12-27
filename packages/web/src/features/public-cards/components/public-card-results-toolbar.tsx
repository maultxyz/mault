import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { PublicCardResultsToolbarProps } from "@/lib/interfaces/public-cards";
import type { PublicCardSort } from "@magic-vault/shared";
import { IconAdjustmentsHorizontal, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PublicCardResultsToolbar({
  total,
  appliedFilters,
  onClearFilters,
  onOpenFilters,
  sort,
  sorts,
  onSortChange,
  gameSwitcher,
}: PublicCardResultsToolbarProps) {
  const { t } = useTranslation("cards");
  const isMobile = useIsMobile();

  const sortSelect = (
    <Select value={sort} onValueChange={(next) => onSortChange(next as PublicCardSort)}>
      <SelectTrigger
        aria-label={t("publicBrowse.sortLabel")}
        className="max-md:min-w-0 max-md:flex-1 md:w-auto"
      >
        <SelectValue>{t(`publicBrowse.sorts.${sort}`)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {sorts.map((option) => (
          <SelectItem key={option} value={option}>
            {t(`publicBrowse.sorts.${option}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  const resultCount = (
    <p role="status" className="shrink-0 text-control font-medium tabular-nums">
      {total === undefined ? "" : t("publicBrowse.resultCount", { count: total })}
    </p>
  );
  const chips = appliedFilters.length > 0 && (
    <ul
      aria-label={t("cardFilters.applied")}
      className="flex min-w-0 items-center gap-1.5 max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 max-md:py-0.5 md:flex-1 md:flex-wrap"
    >
      {appliedFilters.map((filter) => (
        <li key={filter.key} className="min-w-0 max-md:shrink-0">
          <Button
            type="button"
            variant="outline-selected"
            className="max-w-64"
            aria-label={t("cardFilters.removeApplied", { name: filter.name, value: filter.value })}
            onClick={filter.remove}
          >
            <span className="truncate">{filter.value}</span>
            <IconX />
          </Button>
        </li>
      ))}
      {appliedFilters.length > 1 && (
        <li className="shrink-0">
          <Button type="button" variant="ghost" onClick={onClearFilters}>
            {t("cardFilters.clearAll")}
          </Button>
        </li>
      )}
    </ul>
  );

  if (isMobile) {
    return (
      <>
        <div className="sticky top-0 z-40 -mx-4 flex gap-1.5 bg-background px-4 py-2">
          <Button
            type="button"
            variant={appliedFilters.length > 0 ? "outline-selected" : "outline"}
            onClick={onOpenFilters}
          >
            <IconAdjustmentsHorizontal />
            {appliedFilters.length > 0
              ? t("publicBrowse.filtersWithCount", { count: appliedFilters.length })
              : t("publicBrowse.filtersHeading")}
          </Button>
          {sortSelect}
        </div>
        <div className="flex flex-col gap-1.5 pb-2">
          {chips}
          <div className="flex min-h-6 items-center justify-between gap-3">
            {resultCount}
            {gameSwitcher}
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="sticky top-0 z-40 -mx-3 flex items-start gap-3 bg-background px-3 py-2">
      <div className="flex min-h-7 items-center">{resultCount}</div>
      {chips}
      <div className="ml-auto shrink-0">{sortSelect}</div>
    </div>
  );
}
