import { CompactPrice } from "@/components/compact-value";
import { EmptyState } from "@/components/empty-state";
import { StatGroup } from "@/components/stat-group";
import { SalesChannelDot } from "@/features/business/components/sales-channel-dot";
import { usePriceSource } from "@/hooks/use-price-source";
import type { BusinessSalesChannelMixProps } from "@/lib/interfaces/business";
import type { StatGroupTile } from "@/lib/interfaces/stat-group";
import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  MISSING_PRICE_TEXT,
  salesChannelMix,
} from "@magic-vault/shared";
import { IconChartBar } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BusinessSalesChannelMix({ channels }: BusinessSalesChannelMixProps) {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const { showsRevenue, total, rows } = salesChannelMix(channels);
  const tiles: StatGroupTile[] = rows
    .filter((row) => row.value > 0)
    .map((row) => ({
      key: row.channel ?? "notSet",
      label: t(`salesChannels.names.${row.channel ?? "notSet"}`),
      labelAdornment: <SalesChannelDot channel={row.channel} />,
      value: showsRevenue ? <CompactPrice value={row.revenue ?? 0} /> : row.cardCount,
      detail: showsRevenue
        ? t("salesChannels.mix.shareOfSales", { percent: row.percent })
        : t("salesChannels.mix.shareOfCards", { percent: row.percent }),
      secondaryDetail: [
        t("salesChannels.mix.orderCount", { count: row.orderCount }),
        ...(showsRevenue
          ? [
              t("salesChannels.mix.averageCardValue", {
                value: row.cardCount > 0 ? format((row.revenue ?? 0) / row.cardCount) : MISSING_PRICE_TEXT,
              }),
            ]
          : []),
      ].join(" · "),
    }));

  return (
    <div className="flex flex-col gap-2">
      <StatGroup
        heading={t("salesChannels.mix.title")}
        description={t("salesChannels.mix.description", { days: BUSINESS_OVERVIEW_SALES_DAYS })}
        gridClassName="grid-cols-2 lg:grid-cols-4"
        tiles={tiles}
      />
      {total === 0 && (
        <EmptyState
          size="compact"
          icon={IconChartBar}
          title={t("salesChannels.mix.emptyTitle")}
          description={t("salesChannels.mix.emptyDescription")}
        />
      )}
    </div>
  );
}
