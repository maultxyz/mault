import { BUSINESS_OVERVIEW_SALES_DAYS, SALES_CHANNEL_COLORS, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { SectionHeader } from "@/components/ui/section-header";
import { Surface } from "@/components/ui/surface";
import { usePricing } from "@/hooks/use-pricing";
import { SPACING } from "@/lib/constants/theme";
import { SALES_CHANNEL_BAR_HEIGHT, SALES_CHANNEL_DOT_SIZE } from "@/lib/constants/business";
import type { BusinessSalesChannelMixProps } from "@/lib/interfaces/business";

export function BusinessSalesChannelMix({ channels }: BusinessSalesChannelMixProps) {
  const { t } = useTranslation();
  const { format } = usePricing();
  const showsRevenue = channels.every((channel) => channel.revenue !== null);
  const shareOf = (channel: (typeof channels)[number]) =>
    showsRevenue ? (channel.revenue ?? 0) : channel.cardCount;
  const total = channels.reduce((sum, channel) => sum + shareOf(channel), 0);

  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("business.salesChannels.mix.title")} />
      <Surface>
        {total === 0 ? (
          <View style={{ gap: SPACING.xs }}>
            <AppText weight="medium">{t("business.salesChannels.mix.emptyTitle")}</AppText>
            <AppText size="sm" tone="secondary">
              {t("business.salesChannels.mix.emptyDescription")}
            </AppText>
          </View>
        ) : (
          <View style={{ gap: SPACING.md }}>
            <AppText size="sm" tone="secondary">
              {t("business.salesChannels.mix.description", { days: BUSINESS_OVERVIEW_SALES_DAYS })}
            </AppText>
            <View
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              style={{
                flexDirection: "row",
                gap: 2,
                height: SALES_CHANNEL_BAR_HEIGHT,
                borderRadius: SALES_CHANNEL_BAR_HEIGHT / 2,
                overflow: "hidden",
              }}
            >
              {channels
                .filter((channel) => shareOf(channel) > 0)
                .map((channel) => (
                  <View
                    key={channel.channel ?? "notSet"}
                    style={{
                      flexGrow: shareOf(channel),
                      backgroundColor: SALES_CHANNEL_COLORS[channel.channel ?? "notSet"],
                    }}
                  />
                ))}
            </View>
            {channels.map((channel) => {
              const name = t(`business.salesChannels.names.${channel.channel ?? "notSet"}`);
              const percent = total > 0 ? Math.round((shareOf(channel) / total) * 100) : 0;
              const amount = showsRevenue
                ? format(channel.revenue ?? 0)
                : t("business.overview.cards", { count: channel.cardCount });
              const share = t("business.salesChannels.mix.share", { percent });
              const detail = [
                t("business.salesChannels.mix.orderCount", { count: channel.orderCount }),
                ...(showsRevenue
                  ? [
                      t("business.salesChannels.mix.averageCardValue", {
                        value:
                          channel.cardCount > 0
                            ? format((channel.revenue ?? 0) / channel.cardCount)
                            : MISSING_PRICE_TEXT,
                      }),
                    ]
                  : []),
              ].join(" · ");
              return (
                <View
                  key={channel.channel ?? "notSet"}
                  accessible
                  accessibilityLabel={`${name}: ${amount}, ${share}. ${detail}`}
                  style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}
                >
                  <View
                    style={{
                      width: SALES_CHANNEL_DOT_SIZE,
                      height: SALES_CHANNEL_DOT_SIZE,
                      borderRadius: SALES_CHANNEL_DOT_SIZE / 2,
                      backgroundColor: SALES_CHANNEL_COLORS[channel.channel ?? "notSet"],
                    }}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText weight="medium">{name}</AppText>
                    <AppText size="sm" tone="secondary">{detail}</AppText>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 2 }}>
                    <AppText weight="medium">{amount}</AppText>
                    <AppText size="sm" tone="secondary">{share}</AppText>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Surface>
    </View>
  );
}
