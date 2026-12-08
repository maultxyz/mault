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
}: BusinessStatusFilterProps<T>) {
  const { t } = useTranslation();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const options = [
    { value: BUSINESS_STATUS_FILTER_ALL, label: t("business.filters.allStatuses") },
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
          title={t("business.filters.status")}
          value={value ? labelOf(value) : t("business.filters.allStatuses")}
          onPress={() => setIsPickerOpen(true)}
        />
      </ListGroup>
      <OptionSheet
        visible={isPickerOpen}
        title={t("business.filters.status")}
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
