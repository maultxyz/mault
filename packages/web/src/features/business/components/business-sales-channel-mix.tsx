import { CompactPrice } from "@/components/compact-value";
import { SettingsSection } from "@/components/settings-section";
import { SalesChannelDot } from "@/features/business/components/sales-channel-dot";
import { usePriceSource } from "@/hooks/use-price-source";
import { PROGRESS_SIZE_CLASS, PROGRESS_TRACK_CLASS } from "@/lib/constants/ui";
import type { BusinessSalesChannelMixProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { SALES_CHANNEL_COLORS, salesChannelMix } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function BusinessSalesChannelMix({ channels }: BusinessSalesChannelMixProps) {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const { showsRevenue, rows } = salesChannelMix(channels);
  const usedRows = rows.filter((row) => row.value > 0);

  return (
    <SettingsSection heading={t("salesChannels.mix.title")}>
      {usedRows.length === 0 ? (
        <p className="text-sm text-foreground/70">{t("salesChannels.mix.emptyDescription")}</p>
      ) : (
        <ul className="flex flex-col gap-3 md:gap-2.5">
          {usedRows.map((row) => (
            <li key={row.channel ?? "notSet"} className="flex flex-col gap-1">
              <span className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-1.5 font-medium">
                  <SalesChannelDot channel={row.channel} />
                  <span className="truncate">
                    {t(`salesChannels.names.${row.channel ?? "notSet"}`)}
                  </span>
                </span>
                <span className="shrink-0 font-medium tabular-nums">
                  {showsRevenue ? (
                    <CompactPrice value={row.revenue ?? 0} />
                  ) : (
                    t("overview.cards", { count: row.cardCount })
                  )}
                </span>
              </span>
              <span aria-hidden className={cn("block", PROGRESS_TRACK_CLASS, PROGRESS_SIZE_CLASS.default)}>
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${row.percent}%`,
                    backgroundColor: SALES_CHANNEL_COLORS[row.channel ?? "notSet"],
                  }}
                />
              </span>
              <span className="text-2xs text-foreground/70 tabular-nums">
                {[
                  t(
                    showsRevenue
                      ? "salesChannels.mix.shareOfSales"
                      : "salesChannels.mix.shareOfCards",
                    { percent: row.percent },
                  ),
                  t("salesChannels.mix.orderCount", { count: row.orderCount }),
                  showsRevenue && row.cardCount > 0
                    ? t("salesChannels.mix.averageCardValue", {
                        value: format((row.revenue ?? 0) / row.cardCount),
                      })
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
