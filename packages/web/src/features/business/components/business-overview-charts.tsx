import { EmptyState } from "@/components/empty-state";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { SettingsSection } from "@/components/settings-section";
import { formatShortDay } from "@/features/business/lib/business-overview";
import { AreaChart } from "@/features/stats/components/area-chart";
import { usePriceSource } from "@/hooks/use-price-source";
import { BUSINESS_SALES_METRICS } from "@/lib/constants/business";
import type {
  BusinessInventoryValueChartProps,
  BusinessSalesChartProps,
  BusinessSalesMetric,
} from "@/lib/interfaces/business";
import { formatCompactNumber } from "@magic-vault/shared";
import { IconChartLine } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function BusinessSalesChart({ sales }: BusinessSalesChartProps) {
  const { t, i18n } = useTranslation("business");
  const locale = i18n.language;
  const { format, formatCompact } = usePriceSource();
  const showsRevenue = sales.total != null;
  const [metric, setMetric] = useState<BusinessSalesMetric>(
    showsRevenue ? "revenue" : "count",
  );
  const shownMetric: BusinessSalesMetric = showsRevenue ? metric : "count";

  return (
    <SettingsSection
      heading={t("overview.sales.title")}
      action={
        showsRevenue ? (
          <ResponsiveSegmented
            label={t("overview.sales.title")}
            items={BUSINESS_SALES_METRICS.map((option) => ({
              key: option,
              label: t(`overview.sales.metrics.${option}`),
            }))}
            value={shownMetric}
            onChange={setMetric}
          />
        ) : undefined
      }
    >
      <AreaChart
        tone={shownMetric === "revenue" ? "value" : "cards"}
        ariaLabel={t(`overview.sales.metrics.${shownMetric}`)}
        data={sales.history.map((day) => ({
          key: day.day,
          label: formatShortDay(new Date(`${day.day}T00:00:00Z`), locale, "UTC"),
          value: shownMetric === "revenue" ? (day.revenue ?? 0) : day.cardCount,
        }))}
        formatValue={(value) =>
          shownMetric === "revenue"
            ? format(value)
            : t("overview.cards", { count: value })
        }
        formatAxisValue={(value) =>
          shownMetric === "revenue" ? formatCompact(value) : formatCompactNumber(value, locale)
        }
        endLabel={t("overview.sales.today")}
      />
    </SettingsSection>
  );
}

export function BusinessInventoryValueChart({ report }: BusinessInventoryValueChartProps) {
  const { t, i18n } = useTranslation("business");
  const { format, formatCompact } = usePriceSource();
  const history = report.valueHistory ?? [];

  return (
    <SettingsSection heading={t("overview.stock.chartTitle")}>
      {history.length < 2 ? (
        <EmptyState
          size="compact"
          icon={IconChartLine}
          title={t("reports.inventory.historyEmpty")}
          description={t("reports.inventory.historyEmptyDescription")}
        />
      ) : (
        <AreaChart
          tone="value"
          ariaLabel={t("overview.stock.chartTitle")}
          formatValue={format}
          formatAxisValue={formatCompact}
          data={history.map((point) => ({
            key: point.day,
            label: formatShortDay(new Date(`${point.day}T00:00:00Z`), i18n.language, "UTC"),
            value: point.marketValue,
          }))}
        />
      )}
    </SettingsSection>
  );
}
