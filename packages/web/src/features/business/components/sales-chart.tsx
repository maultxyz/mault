import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { SettingsSection } from "@/components/settings-section";
import { AreaChart } from "@/features/stats/components/area-chart";
import { BUSINESS_SALES_METRICS } from "@/lib/constants/business";
import type { BusinessSalesMetric, SalesChartProps } from "@/lib/interfaces/business";
import {
  formatCompactNumber,
  formatCompactPriceInCurrency,
  formatPriceInCurrency,
} from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function SalesChart({ history, currency }: SalesChartProps) {
  const { t, i18n } = useTranslation("business");
  const [metric, setMetric] = useState<BusinessSalesMetric>("revenue");
  const showsRevenue = history.every((day) => day.revenue != null);
  const shownMetric: BusinessSalesMetric = showsRevenue ? metric : "count";
  const dayFormat = new Intl.DateTimeFormat(i18n.language, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  return (
    <SettingsSection
      heading={t("overview.sales.title")}
      className="max-md:p-3"
      action={
        showsRevenue ? (
          <ResponsiveSegmented<BusinessSalesMetric>
            label={t("sales.chartMetric")}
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
        ariaLabel={`${t("overview.sales.title")}: ${t(`overview.sales.metrics.${shownMetric}`)}`}
        data={history.map((day) => ({
          key: day.day,
          label: dayFormat.format(new Date(`${day.day}T00:00:00Z`)),
          value: shownMetric === "revenue" ? (day.revenue ?? 0) : day.cardCount,
        }))}
        formatValue={(value) =>
          shownMetric === "revenue"
            ? formatPriceInCurrency(value, currency)
            : t("overview.cards", { count: value })
        }
        formatAxisValue={(value) =>
          shownMetric === "revenue"
            ? formatCompactPriceInCurrency(value, currency)
            : formatCompactNumber(value, i18n.language)
        }
      />
    </SettingsSection>
  );
}
