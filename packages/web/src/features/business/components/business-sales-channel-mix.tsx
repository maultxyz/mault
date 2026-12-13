import { EmptyState } from "@/components/empty-state";
import { SettingsSection } from "@/components/settings-section";
import { SalesChannelDot } from "@/features/business/components/sales-channel-dot";
import { usePriceSource } from "@/hooks/use-price-source";
import type { BusinessSalesChannelMixProps } from "@/lib/interfaces/business";
import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  MISSING_PRICE_TEXT,
  SALES_CHANNEL_COLORS,
} from "@magic-vault/shared";
import { IconChartBar } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BusinessSalesChannelMix({ channels }: BusinessSalesChannelMixProps) {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const showsRevenue = channels.every((channel) => channel.revenue !== null);
  const shareOf = (channel: (typeof channels)[number]) =>
    showsRevenue ? (channel.revenue ?? 0) : channel.cardCount;
  const total = channels.reduce((sum, channel) => sum + shareOf(channel), 0);
  const percentOf = (channel: (typeof channels)[number]) =>
    total > 0 ? Math.round((shareOf(channel) / total) * 100) : 0;

  return (
    <SettingsSection
      heading={t("salesChannels.mix.title")}
      description={t("salesChannels.mix.description", { days: BUSINESS_OVERVIEW_SALES_DAYS })}
    >
      {total === 0 ? (
        <EmptyState
          size="compact"
          icon={IconChartBar}
          title={t("salesChannels.mix.emptyTitle")}
          description={t("salesChannels.mix.emptyDescription")}
        />
      ) : (
        <div className="flex flex-col gap-3 md:gap-2">
          <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full">
            {channels
              .filter((channel) => shareOf(channel) > 0)
              .map((channel) => (
                <span
                  key={channel.channel ?? "notSet"}
                  className="h-full"
                  style={{
                    flexGrow: shareOf(channel),
                    backgroundColor: SALES_CHANNEL_COLORS[channel.channel ?? "notSet"],
                  }}
                />
              ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="border-b border-border text-left text-xs text-foreground/70">
                  <th scope="col" className="py-1.5 pr-3 font-medium">
                    {t("salesChannels.mix.channel")}
                  </th>
                  <th scope="col" className="py-1.5 pr-3 text-right font-medium">
                    {showsRevenue ? t("salesChannels.mix.itemSales") : t("salesChannels.mix.cards")}
                  </th>
                  <th scope="col" className="py-1.5 pr-3 text-right font-medium">
                    {t("salesChannels.mix.orders")}
                  </th>
                  {showsRevenue && (
                    <th scope="col" className="py-1.5 text-right font-medium">
                      {t("salesChannels.mix.averageCard")}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {channels.map((channel) => (
                  <tr key={channel.channel ?? "notSet"} className="border-b border-border last:border-0">
                    <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                      <span className="flex items-center gap-2">
                        <SalesChannelDot channel={channel.channel} />
                        {t(`salesChannels.names.${channel.channel ?? "notSet"}`)}
                      </span>
                    </th>
                    <td className="py-1.5 pr-3 text-right whitespace-nowrap">
                      {showsRevenue ? format(channel.revenue ?? 0) : channel.cardCount}
                      <span className="ml-1.5 text-xs text-foreground/70">
                        {t("salesChannels.mix.share", { percent: percentOf(channel) })}
                      </span>
                    </td>
                    <td className="py-1.5 pr-3 text-right">{channel.orderCount}</td>
                    {showsRevenue && (
                      <td className="py-1.5 text-right">
                        {channel.cardCount > 0
                          ? format((channel.revenue ?? 0) / channel.cardCount)
                          : MISSING_PRICE_TEXT}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </SettingsSection>
  );
}
