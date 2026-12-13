import {
  BUSINESS_OVERVIEW_SALES_DAYS,
  MISSING_PRICE_TEXT,
  SALES_CHANNEL_COLORS,
  salesChannelMix,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { SectionHeader } from "@/components/ui/section-header";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { Surface } from "@/components/ui/surface";
import { useCompactCount } from "@/hooks/use-compact-count";
import { usePricing } from "@/hooks/use-pricing";
import { SPACING } from "@/lib/constants/theme";
import type { BusinessSalesChannelMixProps } from "@/lib/interfaces/business";

export function BusinessSalesChannelMix({ channels }: BusinessSalesChannelMixProps) {
  const { t } = useTranslation();
  const { format, formatCompact } = usePricing();
  const compactCount = useCompactCount();
  const { showsRevenue, total, rows } = salesChannelMix(channels);

  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("business.salesChannels.mix.title")} />
      {total > 0 ? (
        <AppText size="sm" tone="secondary">
          {t("business.salesChannels.mix.description", { days: BUSINESS_OVERVIEW_SALES_DAYS })}
        </AppText>
      ) : null}
      <StatGroup>
        {total === 0 ? (
          <View style={{ flexBasis: "100%", paddingHorizontal: SPACING.xs }}>
            <Surface>
              <View style={{ gap: SPACING.xs }}>
                <AppText weight="medium">{t("business.salesChannels.mix.emptyTitle")}</AppText>
                <AppText size="sm" tone="secondary">
                  {t("business.salesChannels.mix.emptyDescription")}
                </AppText>
              </View>
            </Surface>
          </View>
        ) : (
          rows
            .filter((row) => row.value > 0)
            .map((row) => (
              <StatTile
                key={row.channel ?? "notSet"}
                label={t(`business.salesChannels.names.${row.channel ?? "notSet"}`)}
                dotColor={SALES_CHANNEL_COLORS[row.channel ?? "notSet"]}
                {...(showsRevenue
                  ? { value: formatCompact(row.revenue ?? 0), exactValue: format(row.revenue ?? 0) }
                  : compactCount(row.cardCount))}
                hint={
                  showsRevenue
                    ? t("business.salesChannels.mix.shareOfSales", { percent: row.percent })
                    : t("business.salesChannels.mix.shareOfCards", { percent: row.percent })
                }
                secondaryHint={[
                  t("business.salesChannels.mix.orderCount", { count: row.orderCount }),
                  ...(showsRevenue
                    ? [
                        t("business.salesChannels.mix.averageCardValue", {
                          value:
                            row.cardCount > 0
                              ? format((row.revenue ?? 0) / row.cardCount)
                              : MISSING_PRICE_TEXT,
                        }),
                      ]
                    : []),
                ].join(" · ")}
              />
            ))
        )}
      </StatGroup>
    </View>
  );
}
