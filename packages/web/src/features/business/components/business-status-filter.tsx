import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MobileFilterChip } from "@/features/business/components/mobile-filter-chip";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { BUSINESS_STATUS_FILTER_ALL } from "@/lib/constants/business";
import type {
  BusinessListFiltersProps,
  BusinessStatusFilterProps,
} from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function BusinessStatusFilter<T extends string>({
  statuses,
  value,
  onChange,
  labelOf,
  leadingChips,
}: BusinessStatusFilterProps<T>) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <div
        role="group"
        aria-label={t("filters.status")}
        className="-mx-4 -my-1 flex min-w-full shrink-0 gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]"
      >
        {leadingChips}
        {statuses.map((status) => (
          <MobileFilterChip
            key={status}
            label={labelOf(status)}
            isSelected={status === value}
            onToggle={() => onChange(status === value ? null : status)}
          />
        ))}
      </div>
    );
  }
  return (
    <Select
      value={value ?? BUSINESS_STATUS_FILTER_ALL}
      onValueChange={(next) =>
        onChange(statuses.find((status) => status === next) ?? null)
      }
    >
      <SelectTrigger className="w-32 shrink-0" aria-label={t("filters.status")}>
        <SelectValue>{value ? labelOf(value) : t("filters.allStatuses")}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={BUSINESS_STATUS_FILTER_ALL}>{t("filters.allStatuses")}</SelectItem>
        {statuses.map((status) => (
          <SelectItem key={status} value={status}>
            {labelOf(status)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function BusinessListFilters({ search, filter }: BusinessListFiltersProps) {
  return (
    <div className="flex items-center gap-1.5 max-md:flex-col max-md:items-stretch max-md:gap-3">
      <div className="min-w-0 flex-1">{search}</div>
      {filter}
    </div>
  );
}
