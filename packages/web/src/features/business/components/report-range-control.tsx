import { ResponsiveSegmented } from "@/components/responsive-segmented";
import type { ReportRangeControlProps, SalesRange } from "@/lib/interfaces/business";
import type { StatsRange } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function ReportRangeControl<T extends SalesRange | StatsRange>({
  ranges,
  value,
  onChange,
}: ReportRangeControlProps<T>) {
  const { t } = useTranslation("business");
  return (
    <ResponsiveSegmented<T>
      label={t("reports.range")}
      items={ranges.map((range) => ({ key: range, label: t(`reports.ranges.${range}`) }))}
      value={value}
      onChange={onChange}
    />
  );
}
