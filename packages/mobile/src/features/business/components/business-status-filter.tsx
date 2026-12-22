import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { BUSINESS_STATUS_FILTER_ALL, BUSINESS_STATUS_SEGMENTED_MAX_OPTIONS } from "@/lib/constants/business";
import type { BusinessStatusFilterProps } from "@/lib/interfaces/business";

export function BusinessStatusFilter<T extends string>({
  statuses,
  value,
  onChange,
  labelOf,
  title,
  allLabel,
}: BusinessStatusFilterProps<T>) {
  const { t } = useTranslation();
  const filterTitle = title ?? t("business.filters.status");
  const allOptionLabel = allLabel ?? t("business.filters.allStatuses");
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const options = [
    { value: BUSINESS_STATUS_FILTER_ALL, label: allOptionLabel },
    ...statuses.map((status) => ({ value: status as string, label: labelOf(status) })),
  ];
  const selectedValue = value ?? BUSINESS_STATUS_FILTER_ALL;
  const select = (next: string) => onChange(statuses.find((status) => status === next) ?? null);

  if (options.length <= BUSINESS_STATUS_SEGMENTED_MAX_OPTIONS) {
    return <SegmentedControl options={options} value={selectedValue} onChange={select} />;
  }
  return (
    <>
      <ListGroup>
        <ListRow
          icon="adjust"
          title={filterTitle}
          value={value ? labelOf(value) : allOptionLabel}
          onPress={() => setIsPickerOpen(true)}
        />
      </ListGroup>
      <OptionSheet
        visible={isPickerOpen}
        title={filterTitle}
        options={options}
        selected={[selectedValue]}
        onSelect={(next) => {
          select(next);
          setIsPickerOpen(false);
        }}
        onClose={() => setIsPickerOpen(false)}
      />
    </>
  );
}
